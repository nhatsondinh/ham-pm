#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
export HOST=0.0.0.0
export PORT=${PORT:-3000}
echo "Starting HAM PM server (LAN mode)..."
echo "Local: http://localhost:${PORT}"
echo "LAN:   http://<IP-may-chu>:${PORT}"
( sleep 1; if command -v xdg-open >/dev/null 2>&1; then xdg-open "http://localhost:${PORT}" >/dev/null 2>&1 || true; elif command -v open >/dev/null 2>&1; then open "http://localhost:${PORT}" >/dev/null 2>&1 || true; fi ) &
exec node server.js
