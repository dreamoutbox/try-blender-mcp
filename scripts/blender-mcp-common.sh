#!/usr/bin/env bash
# Shared variables and helpers for the blender-mcp scripts. Meant to be sourced, not executed.
# Example: source "$(dirname "${BASH_SOURCE[0]}")/blender-mcp-common.sh"

USER_PROGRAMS_DIR="${USER_PROGRAMS_DIR:-$HOME/.local/opt}"
BLENDER_VERSION="${BLENDER_VERSION:-5.3.1}"
BLENDER_SERIES="${BLENDER_SERIES:-${BLENDER_VERSION%.*}}"
BLENDER_ARCHIVE_NAME="blender-$BLENDER_VERSION-linux-x64.tar.xz"
BLENDER_DIR="${BLENDER_DIR:-$USER_PROGRAMS_DIR/blender-$BLENDER_VERSION-linux-x64}"
BLENDER_BIN="$BLENDER_DIR/blender"
MCP_SERVER_REPO_DIR="${MCP_SERVER_REPO_DIR:-$USER_PROGRAMS_DIR/blender_mcp}"
MCP_PORT="${MCP_PORT:-9876}"

WORK_DIR="${WORK_DIR:-${XDG_STATE_HOME:-$HOME/.local/state}/blender-mcp}"
PID_FILE="$WORK_DIR/bridge.pid"
LOG_FILE="$WORK_DIR/bridge.log"

log() { echo "[blender-mcp] $*"; }

port_is_open() {
    (exec 3<>"/dev/tcp/127.0.0.1/$MCP_PORT") 2>/dev/null
}

bridge_is_running() {
    [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null
}
