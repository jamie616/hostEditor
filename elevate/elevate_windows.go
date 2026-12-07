//go:build windows

package elevate

import (
	"errors"
	"fmt"
	"os"
	"slices"
	"syscall"
	"unsafe"
)

var (
	shell32           = syscall.NewLazyDLL("shell32.dll")
	procShellExecuteW = shell32.NewProc("ShellExecuteW")
)

// RequestElevation relaunches the application with UAC administrator privileges
// on Windows if the hosts file is not directly writable.
func (m *Manager) RequestElevation(path string) error {
	if HasDirectWriteAccess(path) {
		return nil
	}
	if slices.Contains(os.Args[1:], NoElevateFlag) {
		return errors.New("administrator privileges were declined")
	}

	exe, err := os.Executable()
	if err != nil {
		return fmt.Errorf("failed to resolve executable: %w", err)
	}

	verbPtr, _ := syscall.UTF16PtrFromString("runas")
	exePtr, _ := syscall.UTF16PtrFromString(exe)
	argsPtr, _ := syscall.UTF16PtrFromString(NoElevateFlag)

	ret, _, callErr := procShellExecuteW.Call(
		0,
		uintptr(unsafe.Pointer(verbPtr)),
		uintptr(unsafe.Pointer(exePtr)),
		uintptr(unsafe.Pointer(argsPtr)),
		0,
		1, // SW_SHOWNORMAL
	)
	if ret <= 32 {
		return fmt.Errorf("UAC elevation failed or declined (code %d): %v", ret, callErr)
	}

	// Elevated instance launched; exit current non-elevated process.
	os.Exit(0)
	return nil
}

func (m *Manager) platformWriteFallback(_ string, _ string) error {
	return ErrNotElevated
}
