#!/usr/bin/env bash
# Builds the Rust Bevy Skyblock viewer to WebAssembly using cargo and wasm-bindgen
# and outputs a self-contained static bundle at rust-bevy-wasm-preview/dist.
#
# Usage:
#   ./scripts/build-bevy-wasm.sh
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CRATE_DIR="$PROJECT_ROOT/rust-bevy-wasm-preview"
DIST_DIR="$CRATE_DIR/dist"
MODEL_SRC="$PROJECT_ROOT/web-preview/public/models/skyblock-scene.glb"
MODEL_DST="$CRATE_DIR/assets/models/skyblock-scene.glb"

if [[ ! -f "$MODEL_SRC" ]]; then
    echo "[bevy-wasm] Source model not found at $MODEL_SRC" >&2
    exit 1
fi

mkdir -p "$(dirname "$MODEL_DST")"
cp "$MODEL_SRC" "$MODEL_DST"

echo "[bevy-wasm] Compiling wasm32-unknown-unknown release target"
(cd "$CRATE_DIR" && cargo build --release --target wasm32-unknown-unknown)

WASM_FILE="$CRATE_DIR/target/wasm32-unknown-unknown/release/rust_bevy_wasm_preview.wasm"
rm -rf "$DIST_DIR"
mkdir -p "$DIST_DIR"

echo "[bevy-wasm] Generating JS bindings with wasm-bindgen"
wasm-bindgen \
    --target web \
    --no-typescript \
    --remove-name-section \
    --remove-producers-section \
    --out-dir "$DIST_DIR" \
    --out-name rust_bevy_wasm_preview \
    "$WASM_FILE"

cp "$CRATE_DIR/index.html" "$DIST_DIR/index.html"
cp -r "$CRATE_DIR/assets" "$DIST_DIR/assets"

echo "[bevy-wasm] Bundle ready at ./rust-bevy-wasm-preview/dist"
ls -lh "$DIST_DIR/rust_bevy_wasm_preview_bg.wasm"
