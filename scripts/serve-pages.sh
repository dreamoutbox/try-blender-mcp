#!/usr/bin/env bash
# Serves a built static dist directory locally over HTTP (with native application/wasm
# MIME support via Python 3's http.server) for previewing GitHub Pages output.
#
# Usage:
#   ./scripts/serve-pages.sh                       # serves ./dist-pages on 127.0.0.1:8080
#   ./scripts/serve-pages.sh 3000                  # serves ./dist-pages on port 3000
#   ./scripts/serve-pages.sh 3000 web-preview/dist # serves a custom directory on port 3000
#   HOST=0.0.0.0 ./scripts/serve-pages.sh 8080     # binds to all interfaces
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
PORT="${1:-${PORT:-8080}}"
SERVE_DIR="${2:-$PROJECT_ROOT/dist-pages}"
HOST="${HOST:-127.0.0.1}"

if [[ ! -d "$SERVE_DIR" ]]; then
    echo "[serve] Directory not found: $SERVE_DIR" >&2
    echo "[serve] Run ./scripts/build-pages.sh first to generate ./dist-pages." >&2
    exit 1
fi

echo "[serve] Serving $SERVE_DIR at http://$HOST:$PORT/"
echo "[serve]   Rust Bevy WASM: http://$HOST:$PORT/"
echo "[serve]   Three.js:       http://$HOST:$PORT/threejs/"
exec python3 -m http.server "$PORT" --bind "$HOST" --directory "$SERVE_DIR"
