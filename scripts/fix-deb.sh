#!/usr/bin/env bash
set -euo pipefail

DEB_PATH="$(ls build/linux-amd64/*.deb 2>/dev/null | head -n 1 || true)"
if [ -z "$DEB_PATH" ]; then
  echo "No .deb found in build/linux-amd64/" >&2
  exit 1
fi

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

dpkg-deb -R "$DEB_PATH" "$TMP_DIR"
sed -i 's/libwebkit2gtk-4\.1-0\b/libwebkit2gtk-4.1-0 | libwebkit2gtk-4.0-37/g' "$TMP_DIR/DEBIAN/control"
if [ -f "$TMP_DIR/usr/share/applications/hosteditor.desktop" ]; then
  sed -i 's/^Name=.*/Name=host编辑器/' "$TMP_DIR/usr/share/applications/hosteditor.desktop"
fi
dpkg-deb -b "$TMP_DIR" "$DEB_PATH"

echo "Updated Depends in $DEB_PATH:"
dpkg-deb -f "$DEB_PATH" Depends
