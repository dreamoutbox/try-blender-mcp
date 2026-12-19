#!/usr/bin/env bash
# Downloads and extracts Blender Linux x64 into the user programs directory
# (defaults to ~/.local/opt/blender-5.3.1-linux-x64). Skips installation if the
# Blender binary already exists, and cleans up the downloaded archive afterward.
#
# Usage:
#   ./scripts/setup-blender.sh
#   BLENDER_VERSION=5.3.1 ./scripts/setup-blender.sh
#   USER_PROGRAMS_DIR="$HOME/programs" ./scripts/setup-blender.sh
# Env overrides: USER_PROGRAMS_DIR, BLENDER_VERSION, BLENDER_SERIES, BLENDER_DIR, BLENDER_URL
set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/blender-mcp-common.sh"

BLENDER_URL="${BLENDER_URL:-https://mirror.freedif.org/blender/release/Blender$BLENDER_SERIES/$BLENDER_ARCHIVE_NAME}"

if [[ -x "$BLENDER_BIN" ]]; then
    log "Blender already installed at $BLENDER_DIR"
    exit 0
fi

if [[ -e "$BLENDER_DIR" ]]; then
    log "Target path $BLENDER_DIR exists without executable $BLENDER_BIN; remove it first" >&2
    exit 1
fi

command -v curl >/dev/null || { log "curl is required" >&2; exit 1; }
command -v tar >/dev/null || { log "tar is required" >&2; exit 1; }
command -v xz >/dev/null || { log "xz is required" >&2; exit 1; }

INSTALL_PARENT="$(dirname "$BLENDER_DIR")"
mkdir -p "$INSTALL_PARENT"

STAGING_DIR="$(mktemp -d "$INSTALL_PARENT/.blender-install.XXXXXX")"
trap 'rm -rf "$STAGING_DIR"' EXIT

ARCHIVE_PATH="$STAGING_DIR/$BLENDER_ARCHIVE_NAME"
EXTRACTED_DIR="$STAGING_DIR/blender-$BLENDER_VERSION-linux-x64"

log "downloading $BLENDER_URL"
curl -fSL -o "$ARCHIVE_PATH" "$BLENDER_URL"

log "extracting into $BLENDER_DIR"
tar -xJf "$ARCHIVE_PATH" -C "$STAGING_DIR"

if [[ ! -d "$EXTRACTED_DIR" ]]; then
    log "expected extracted directory $EXTRACTED_DIR not found" >&2
    exit 1
fi

mv "$EXTRACTED_DIR" "$BLENDER_DIR"
log "installed Blender at $BLENDER_DIR"
