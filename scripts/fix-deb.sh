#!/usr/bin/env bash
set -euo pipefail

OUT_DIR="${1:-build}"
shopt -s nullglob
DEBS=("$OUT_DIR"/linux-*/*.deb)
if [ "${#DEBS[@]}" -eq 0 ]; then
  echo "No .deb found in $OUT_DIR/linux-*/" >&2
  exit 1
fi

for DEB_PATH in "${DEBS[@]}"; do
  TMP_DIR="$(mktemp -d)"
  dpkg-deb -R "$DEB_PATH" "$TMP_DIR"
  sed -i 's/libwebkit2gtk-4\.1-0\b/libwebkit2gtk-4.1-0 | libwebkit2gtk-4.0-37/g' "$TMP_DIR/DEBIAN/control"
  if [ -f "$TMP_DIR/usr/share/applications/hosteditor.desktop" ]; then
    sed -i 's/^Name=.*/Name=host编辑器/' "$TMP_DIR/usr/share/applications/hosteditor.desktop"
  fi
  dpkg-deb -b "$TMP_DIR" "$DEB_PATH"
  rm -rf "$TMP_DIR"

  echo "Updated Depends in $DEB_PATH:"
  dpkg-deb -f "$DEB_PATH" Depends
done
