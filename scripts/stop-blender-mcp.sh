#!/usr/bin/env bash
# Stops the background Blender MCP bridge started by start-blender-mcp.sh.
#
# Usage:
#   ./scripts/stop-blender-mcp.sh
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/blender-mcp-common.sh"

if bridge_is_running; then
    kill "$(cat "$PID_FILE")"
    log "stopped bridge (pid $(cat "$PID_FILE"))"
else
    log "bridge is not running"
fi
rm -f "$PID_FILE"
