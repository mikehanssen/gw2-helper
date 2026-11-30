#!/usr/bin/env bash
# Regenerates the app icons in build/ from build/icon.svg. electron-builder picks them up from there
# (icon.icns for macOS, icon.ico for Windows); icon.png is also used for the window/dock icon in dev.
# Requires macOS (iconutil) and librsvg (`brew install librsvg`).
set -euo pipefail

BUILD_DIR="$(cd "$(dirname "$0")/../build" && pwd)"
SOURCE="$BUILD_DIR/icon.svg"
WORK_DIR="$(mktemp -d)"
trap 'rm -rf "$WORK_DIR"' EXIT

render() { rsvg-convert --width "$1" --height "$1" "$SOURCE" --output "$2"; }

render 1024 "$BUILD_DIR/icon.png"

ICONSET="$WORK_DIR/icon.iconset"
mkdir "$ICONSET"
for size in 16 32 128 256 512; do
  render "$size" "$ICONSET/icon_${size}x${size}.png"
  render "$((size * 2))" "$ICONSET/icon_${size}x${size}@2x.png"
done
iconutil --convert icns "$ICONSET" --output "$BUILD_DIR/icon.icns"

ICO_SIZES=(16 24 32 48 64 128 256)
for size in "${ICO_SIZES[@]}"; do render "$size" "$WORK_DIR/ico-$size.png"; done
# An .ico is a small directory header followed by embedded PNGs (supported since Windows Vista).
node - "$BUILD_DIR/icon.ico" "${ICO_SIZES[@]/#/$WORK_DIR/ico-}" <<'NODE'
const { readFileSync, writeFileSync } = require('node:fs')
const [output, ...inputs] = process.argv.slice(2)
const images = inputs.map((path) => ({ data: readFileSync(`${path}.png`), size: Number(path.split('-').pop()) }))
const header = Buffer.alloc(6 + 16 * images.length)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(images.length, 4)
let offset = header.length
images.forEach(({ data, size }, index) => {
  const entry = 6 + 16 * index
  header.writeUInt8(size >= 256 ? 0 : size, entry)
  header.writeUInt8(size >= 256 ? 0 : size, entry + 1)
  header.writeUInt16LE(1, entry + 4)
  header.writeUInt16LE(32, entry + 6)
  header.writeUInt32LE(data.length, entry + 8)
  header.writeUInt32LE(offset, entry + 12)
  offset += data.length
})
writeFileSync(output, Buffer.concat([header, ...images.map(({ data }) => data)]))
NODE

echo "Icons written to $BUILD_DIR"
