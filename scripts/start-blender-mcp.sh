#!/usr/bin/env bash
# Starts the headless Blender MCP bridge in the background and waits until its port is open.
# Does nothing if the bridge is already running. Requires setup-blender-mcp.sh to have run once.
#
# Usage:
#   ./scripts/start-blender-mcp.sh
set -euo pipefail
source "$(dirname "${BASH_SOURCE[0]}")/blender-mcp-common.sh"

[[ -x "$BLENDER_BIN" ]] || { log "Blender not found at $BLENDER_BIN"; exit 1; }
mkdir -p "$WORK_DIR"

if bridge_is_running && port_is_open; then
    log "already running (pid $(cat "$PID_FILE")) on port $MCP_PORT"
    exit 0
fi

# --online-mode: the add-on refuses to run without online access.
# setsid: detach so the bridge survives the calling shell/session.
log "starting headless Blender bridge on port $MCP_PORT"
setsid nohup "$BLENDER_BIN" --background --online-mode --command blender_mcp --port "$MCP_PORT" \
    >"$LOG_FILE" 2>&1 &
echo $! >"$PID_FILE"

for _ in $(seq 1 60); do
    if port_is_open; then
        log "ready: bridge listening on 127.0.0.1:$MCP_PORT (pid $(cat "$PID_FILE"))"
        exit 0
    fi
    sleep 1
done
log "bridge did not open port $MCP_PORT; see $LOG_FILE"
exit 1
