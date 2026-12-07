//go:build !linux && !darwin && !windows

package elevate

// RequestElevation is a no-op on unsupported platforms; falls back to direct write checks.
func (m *Manager) RequestElevation(path string) error {
	if HasDirectWriteAccess(path) {
		return nil
	}
	return ErrNotElevated
}

func (m *Manager) platformWriteFallback(_ string, _ string) error {
	return ErrNotElevated
}
