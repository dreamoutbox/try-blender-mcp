#!/usr/bin/env bash
# Builds both the Rust Bevy WASM viewer and the Vite Three.js viewer, then assembles
# a GitHub Pages output directory at ./dist-pages with:
#   /         -> Rust Bevy WASM viewer
#   /threejs/ -> Three.js viewer
#
# Usage:
#   ./scripts/build-pages.sh
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PAGES_DIR="$PROJECT_ROOT/dist-pages"
BEVY_DIST="$PROJECT_ROOT/rust-bevy-wasm-preview/dist"
WEB_DIR="$PROJECT_ROOT/web-preview"

"$PROJECT_ROOT/scripts/build-bevy-wasm.sh"

echo "[pages] Building Three.js web preview"
(cd "$WEB_DIR" && pnpm build)

rm -rf "$PAGES_DIR"
mkdir -p "$PAGES_DIR/threejs"

cp -r "$BEVY_DIST/." "$PAGES_DIR/"
cp -r "$WEB_DIR/dist/." "$PAGES_DIR/threejs/"
touch "$PAGES_DIR/.nojekyll"

echo "[pages] Output ready at ./dist-pages"
ls -la "$PAGES_DIR" "$PAGES_DIR/threejs"
