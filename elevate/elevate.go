package elevate

import (
	"bufio"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"os"
	"os/exec"
	"sync"
)

const (
	HelperFlag    = "--host-helper"
	NoElevateFlag = "--no-elevate"
)

var ErrNotElevated = errors.New("administrator/root privileges required to modify hosts file")

type helperReq struct {
	Op      string `json:"op"`
	Path    string `json:"path,omitempty"`
	Content string `json:"content,omitempty"`
}

type helperResp struct {
	OK    bool   `json:"ok"`
	Error string `json:"error,omitempty"`
}

// RunHelper runs the privileged stdin/stdout JSON-line worker loop.
// It is invoked when the binary is started with HelperFlag (e.g. via pkexec).
func RunHelper() {
	scanner := bufio.NewScanner(os.Stdin)
	// Allow large hosts files up to 16MB
	scanner.Buffer(make([]byte, 64*1024), 16*1024*1024)
	enc := json.NewEncoder(os.Stdout)

	for scanner.Scan() {
		var req helperReq
		if err := json.Unmarshal(scanner.Bytes(), &req); err != nil {
			_ = enc.Encode(helperResp{OK: false, Error: err.Error()})
			continue
		}

		switch req.Op {
		case "ping":
			_ = enc.Encode(helperResp{OK: true})
		case "write":
			if req.Path == "" {
				_ = enc.Encode(helperResp{OK: false, Error: "empty path"})
				continue
			}
			if err := os.WriteFile(req.Path, []byte(req.Content), 0644); err != nil {
				_ = enc.Encode(helperResp{OK: false, Error: err.Error()})
				continue
			}
			_ = enc.Encode(helperResp{OK: true})
		default:
			_ = enc.Encode(helperResp{OK: false, Error: "unknown op: " + req.Op})
		}
	}
}

// Manager coordinates direct writes and elevated helper subprocess writes.
type Manager struct {
	mu     sync.Mutex
	cmd    *exec.Cmd
	stdin  io.WriteCloser
	stdout *bufio.Reader
	alive  bool
}

// NewManager creates a new privilege manager.
func NewManager() *Manager {
	return &Manager{}
}

// HasDirectWriteAccess checks if the current process can write directly to path.
func HasDirectWriteAccess(path string) bool {
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_APPEND, 0)
	if err != nil {
		return false
	}
	_ = f.Close()
	return true
}

// IsElevated reports whether we can currently write to the hosts file
// (either directly or via an active privileged helper).
func (m *Manager) IsElevated(path string) bool {
	if HasDirectWriteAccess(path) {
		return true
	}
	m.mu.Lock()
	defer m.mu.Unlock()
	return m.alive
}

// WriteHosts writes content to path, using direct access or the elevated mechanism.
func (m *Manager) WriteHosts(path, content string) error {
	if HasDirectWriteAccess(path) {
		return os.WriteFile(path, []byte(content), 0644)
	}

	m.mu.Lock()
	defer m.mu.Unlock()

	if m.alive {
		if err := m.sendHelperLocked(helperReq{Op: "write", Path: path, Content: content}); err == nil {
			return nil
		} else {
			m.cleanupLocked()
			return err
		}
	}

	return m.platformWriteFallback(path, content)
}

// Close terminates any running elevated helper subprocess.
func (m *Manager) Close() {
	m.mu.Lock()
	defer m.mu.Unlock()
	m.cleanupLocked()
}

func (m *Manager) cleanupLocked() {
	m.alive = false
	if m.stdin != nil {
		_ = m.stdin.Close()
		m.stdin = nil
	}
	if m.cmd != nil && m.cmd.Process != nil {
		_ = m.cmd.Process.Kill()
		_ = m.cmd.Wait()
	}
	m.cmd = nil
	m.stdout = nil
}

func (m *Manager) sendHelperLocked(req helperReq) error {
	if !m.alive || m.stdin == nil || m.stdout == nil {
		return ErrNotElevated
	}
	data, err := json.Marshal(req)
	if err != nil {
		return err
	}
	data = append(data, '\n')
	if _, err := m.stdin.Write(data); err != nil {
		return fmt.Errorf("helper write failed: %w", err)
	}
	line, err := m.stdout.ReadBytes('\n')
	if err != nil {
		return fmt.Errorf("helper read failed: %w", err)
	}
	var resp helperResp
	if err := json.Unmarshal(line, &resp); err != nil {
		return fmt.Errorf("helper invalid response: %w", err)
	}
	if !resp.OK {
		return errors.New(resp.Error)
	}
	return nil
}
