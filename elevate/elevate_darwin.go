//go:build darwin

package elevate

import (
	"fmt"
	"os"
	"os/exec"
	"strings"
)

// RequestElevation prompts for administrator privileges on macOS via osascript
// if the hosts file is not directly writable.
func (m *Manager) RequestElevation(path string) error {
	if HasDirectWriteAccess(path) {
		return nil
	}
	// On macOS, osascript triggers the native TouchID / password dialog.
	// We verify authorization on startup so the user knows elevation is available.
	cmd := exec.Command("osascript", "-e", `do shell script "true" with administrator privileges`)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("administrator authorization failed: %s (%w)", strings.TrimSpace(string(out)), err)
	}
	m.mu.Lock()
	m.alive = true
	m.mu.Unlock()
	return nil
}

func (m *Manager) platformWriteFallback(path string, content string) error {
	tmp, err := os.CreateTemp("", "hosteditor-*")
	if err != nil {
		return err
	}
	tmpPath := tmp.Name()
	defer os.Remove(tmpPath)

	if _, err := tmp.WriteString(content); err != nil {
		_ = tmp.Close()
		return err
	}
	if err := tmp.Close(); err != nil {
		return err
	}

	escapedTmp := strings.ReplaceAll(tmpPath, `'`, `'\''`)
	escapedDst := strings.ReplaceAll(path, `'`, `'\''`)
	script := fmt.Sprintf(`do shell script "cat '%s' > '%s'" with administrator privileges`, escapedTmp, escapedDst)
	cmd := exec.Command("osascript", "-e", script)
	if out, err := cmd.CombinedOutput(); err != nil {
		return fmt.Errorf("failed to write hosts with administrator privileges: %s (%w)", strings.TrimSpace(string(out)), err)
	}
	return nil
}
