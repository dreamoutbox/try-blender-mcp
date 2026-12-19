#!/usr/bin/env bash
# Shared variables and helpers for the blender-mcp scripts. Meant to be sourced, not executed.
# Example: source "$(dirname "${BASH_SOURCE[0]}")/blender-mcp-common.sh"

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BLENDER_DIR="${BLENDER_DIR:-$PROJECT_ROOT/blender-5.3.1-linux-x64}"
BLENDER_BIN="$BLENDER_DIR/blender"
MCP_PORT="${MCP_PORT:-9876}"

WORK_DIR="$PROJECT_ROOT/.blender-mcp"
PID_FILE="$WORK_DIR/bridge.pid"
LOG_FILE="$WORK_DIR/bridge.log"

log() { echo "[blender-mcp] $*"; }

port_is_open() {
    (exec 3<>"/dev/tcp/127.0.0.1/$MCP_PORT") 2>/dev/null
}

bridge_is_running() {
    [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE")" 2>/dev/null
}
