# HostEditor

A lightweight desktop `hosts` file editor built with **Go + [MyGo](https://github.com/egoist/mygo) + TypeScript**. It manages custom host rules safely inside a dedicated block while keeping system defaults and external configurations untouched.

---

## Features

- **Isolated Managed Block**: Only modifies entries inside HostEditor's dedicated marker block in your `hosts` file. System defaults (e.g., `localhost`) and third-party/manual entries outside the block are never modified or deleted.
- **System & External Protection Drawer**: Expand **System / External** at any time to inspect protected read-only entries.
- **Single & Batch Import**:
  - Add or edit individual entries (IPv4/IPv6, domain, optional comment).
  - Paste multi-line `hosts` snippets with live parse preview—automatically detects commented/disabled lines (`#`), multiple domains per line, and inline comments.
- **Duplicate Domain Detection**: Automatically checks for conflicting domains on add/edit, highlights existing duplicates, and scrolls them into view.
- **Quick Controls**: Per-row enable/disable toggle, **Enable All / Disable All** batch actions, and two-step delete confirmation.
- **Search & Filtering**: Instant search across IP, domain, and comment, plus **All / Enabled / Disabled** status filters.
- **Privilege Check & Elevation**: Detects write access to the system `hosts` file and lets you request administrator/root privileges directly from the UI when in read-only mode.
- **Multi-Language UI**: Supports **English**, **中文**, **日本語**, and **한국어**, with automatic system locale detection and persistence.

---

## Usage

### 1. Launch & Permissions
- The top bar displays your OS/architecture and the active `hosts` file path (click the path to copy it).
- If the status badge shows **Read-only · Elevate** (or the warning banner is visible), click it to request administrator/root permissions. Once granted, it switches to **Writable**.

### 2. Adding Host Rules
Click **Add Host** in the top-right corner (or press `Ctrl+N` / `Cmd+N`):
- **Single Form**: Enter an `IP Address`, `Domain`, and optional `Comment`, then click **Save**.
- **Batch Parse**: Paste multi-line rules into the text area. The preview panel highlights each item as `Valid`, `Disabled`, `Duplicate`, or `Invalid` before importing.

Example batch input:
```text
10.20.21.220 iup11-dm.dev.iup
10.20.21.221 api.dev.iup web.dev.iup # Multiple domains & comment
# 192.168.1.100 disabled.dev.iup
```

### 3. Managing Entries
- **Toggle**: Use the switch on each row to enable/disable a rule, or **Enable All** / **Disable All** in the toolbar.
- **Copy**: Click any IP address or domain in the list to copy it to the clipboard.
- **Edit & Delete**: Click the edit icon to update an entry. Click the trash icon and then **Confirm** within 3 seconds to delete it.
- **Language**: Switch between **中文 / English / 日本語 / 한국어** using the language selector in the top-right toolbar.

### 4. Keyboard Shortcuts
| Shortcut | Action |
| --- | --- |
| `Ctrl + K` / `Cmd + K` | Focus search input |
| `Ctrl + N` / `Cmd + N` | Open Add Host modal |
| `Esc` | Close active modal |

---

## Installation & Development

### Install `.deb` Package (Debian / Ubuntu)
Build artifacts are output to `build/linux-amd64/`:
```bash
sudo apt install ./build/linux-amd64/hosteditor_0.1.0_amd64.deb
```

### Local Development
Requirements: Go (`1.27+`) and Node.js / Bun.

```bash
# Install frontend dependencies
npm install

# Run desktop app in development mode
npm run dev
```

### Build & Verification
```bash
# TypeScript typecheck
npm run typecheck

# Build frontend assets only
npm run build:web

# Run Go unit tests
CGO_ENABLED=0 go test ./...

# Build desktop app and packages (current platform, default linux/amd64)
npm run build

# Rebuild and patch Linux .deb package dependencies
npm run build:deb

# Cross-compile for Windows (windows/amd64)
npm run build:windows

# Cross-compile for macOS Universal (darwin/universal: arm64 + amd64)
npm run build:macos

# Build for macOS, Linux, and Windows at once
npm run build:all

# Or specify custom GOOS/GOARCH targets directly via mygo
npx mygo build -platform linux/arm64,windows/amd64,darwin/arm64
```

> **Note**: Cross-compilation requires no CGO. However, macOS `.dmg` creation/signing requires macOS, and Windows NSIS installer generation (`hosteditor-setup-*.exe`) runs on Windows (cross-compiling from Linux/macOS still produces the `.exe` binary).
