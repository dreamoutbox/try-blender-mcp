#!/usr/bin/env bash
# Sets up Blender MCP end to end with no human interaction:
#   1. downloads the Blender Lab MCP add-on zip and installs + enables it in Blender
#   2. clones the Blender Lab MCP server (stdio side) into ~/.local/opt/blender_mcp and installs its dependencies with uv
#   3. registers the "blender" server in the Antigravity MCP config
#   4. starts the headless bridge via start-blender-mcp.sh
#
# Usage:
#   ./scripts/setup-blender-mcp.sh
# Later runs: ./scripts/start-blender-mcp.sh / ./scripts/stop-blender-mcp.sh
# Env overrides: USER_PROGRAMS_DIR, BLENDER_VERSION, BLENDER_DIR, MCP_SERVER_REPO_DIR, WORK_DIR, MCP_PORT, MCP_CLIENT_CONFIG, ADDON_VERSION
set -euo pipefail

source "$(dirname "${BASH_SOURCE[0]}")/blender-mcp-common.sh"

ADDON_VERSION="${ADDON_VERSION:-1.0.3}"
MCP_CLIENT_CONFIG="${MCP_CLIENT_CONFIG:-$HOME/.gemini/antigravity/mcp_config.json}"

ADDON_ZIP="$WORK_DIR/mcp-$ADDON_VERSION.zip"
ADDON_URL="https://projects.blender.org/lab/blender_mcp/releases/download/v$ADDON_VERSION/mcp-$ADDON_VERSION.zip"
SERVER_REPO_URL="https://projects.blender.org/lab/blender_mcp.git"

[[ -x "$BLENDER_BIN" ]] || { log "Blender not found at $BLENDER_BIN (run ./scripts/setup-blender.sh first)"; exit 1; }
command -v uv >/dev/null || { log "uv is required"; exit 1; }
command -v git >/dev/null || { log "git is required"; exit 1; }
mkdir -p "$WORK_DIR"

# 1. add-on
[[ -f "$ADDON_ZIP" ]] || { log "downloading add-on"; curl -fsSL -o "$ADDON_ZIP" "$ADDON_URL"; }
log "installing + enabling add-on"
"$BLENDER_BIN" --background --command extension install-file \
    --repo user_default --enable "$ADDON_ZIP" >>"$LOG_FILE" 2>&1

# 2. MCP server (stdio side)
if [[ -d "$MCP_SERVER_REPO_DIR/.git" ]]; then
    git -C "$MCP_SERVER_REPO_DIR" pull -q --ff-only || log "git pull failed, using existing checkout"
else
    log "cloning MCP server into $MCP_SERVER_REPO_DIR"
    mkdir -p "$(dirname "$MCP_SERVER_REPO_DIR")"
    git clone -q --depth 1 "$SERVER_REPO_URL" "$MCP_SERVER_REPO_DIR"
fi
log "installing MCP server dependencies"
(cd "$MCP_SERVER_REPO_DIR/mcp" && uv sync -q)

# 3. register with the MCP client (idempotent)
log "registering in $MCP_CLIENT_CONFIG"
mkdir -p "$(dirname "$MCP_CLIENT_CONFIG")"
[[ -f "$MCP_CLIENT_CONFIG" ]] || echo '{"mcpServers": {}}' >"$MCP_CLIENT_CONFIG"
python3 - "$MCP_CLIENT_CONFIG" "$MCP_SERVER_REPO_DIR/mcp" <<'PY'
import json, sys
path, server_dir = sys.argv[1], sys.argv[2]
with open(path) as f:
    config = json.load(f)
config.setdefault("mcpServers", {})["blender"] = {
    "command": "uv",
    "args": ["run", "--directory", server_dir, "blender-mcp"],
}
with open(path, "w") as f:
    json.dump(config, f, indent=2)
PY

# 4. bridge
"$(dirname "${BASH_SOURCE[0]}")/start-blender-mcp.sh"
log "restart/refresh your MCP client to pick up the 'blender' server"
