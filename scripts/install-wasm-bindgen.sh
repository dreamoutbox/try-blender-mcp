#!/usr/bin/env bash
# Installs wasm-bindgen-cli matching the exact wasm-bindgen version locked in
# rust-bevy-wasm-preview/Cargo.lock. Skips installation when the matching version
# is already available on PATH.
#
# Usage:
#   ./scripts/install-wasm-bindgen.sh
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
LOCK_FILE="$PROJECT_ROOT/rust-bevy-wasm-preview/Cargo.lock"

if [[ ! -f "$LOCK_FILE" ]]; then
    echo "[wasm-bindgen] Cargo.lock not found at $LOCK_FILE" >&2
    exit 1
fi

VERSION="$(awk '
    $0 == "name = \"wasm-bindgen\"" { found = 1; next }
    found && $1 == "version" { gsub(/"/, "", $3); print $3; exit }
' "$LOCK_FILE")"

if [[ -z "$VERSION" ]]; then
    echo "[wasm-bindgen] Could not determine wasm-bindgen version from $LOCK_FILE" >&2
    exit 1
fi

if command -v wasm-bindgen >/dev/null 2>&1; then
    CURRENT="$(wasm-bindgen --version | awk '{print $2}')"
    if [[ "$CURRENT" == "$VERSION" ]]; then
        echo "[wasm-bindgen] Already installed: $CURRENT"
        exit 0
    fi
fi

echo "[wasm-bindgen] Installing wasm-bindgen-cli v$VERSION"
cargo install --locked wasm-bindgen-cli --version "$VERSION"
