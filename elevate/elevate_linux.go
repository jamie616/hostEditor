//go:build linux

package elevate

import (
	"bufio"
	"fmt"
	"os"
	"os/exec"
)

// RequestElevation prompts for root privileges on Linux via pkexec and starts
// a persistent helper subprocess over stdin/stdout so the user only authenticates once.
func (m *Manager) RequestElevation(path string) error {
	if HasDirectWriteAccess(path) {
		return nil
	}

	m.mu.Lock()
	defer m.mu.Unlock()

	if m.alive {
		return nil
	}

	pkexecPath, err := exec.LookPath("pkexec")
	if err != nil {
		return fmt.Errorf("pkexec not found; please run with sudo: %w", err)
	}

	exe, err := os.Executable()
	if err != nil {
		return fmt.Errorf("failed to resolve executable path: %w", err)
	}

	cmd := exec.Command(pkexecPath, exe, HelperFlag)
	stdin, err := cmd.StdinPipe()
	if err != nil {
		return fmt.Errorf("failed to create stdin pipe: %w", err)
	}
	stdoutPipe, err := cmd.StdoutPipe()
	if err != nil {
		return fmt.Errorf("failed to create stdout pipe: %w", err)
	}

	if err := cmd.Start(); err != nil {
		return fmt.Errorf("failed to start pkexec helper: %w", err)
	}

	m.cmd = cmd
	m.stdin = stdin
	m.stdout = bufio.NewReader(stdoutPipe)
	m.alive = true

	if err := m.sendHelperLocked(helperReq{Op: "ping"}); err != nil {
		m.cleanupLocked()
		return fmt.Errorf("authentication cancelled or failed: %w", err)
	}

	return nil
}

func (m *Manager) platformWriteFallback(_ string, _ string) error {
	return ErrNotElevated
}
