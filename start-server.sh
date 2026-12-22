#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
PORT="${PORT:-3000}"
HOST="${HOST:-127.0.0.1}"
echo "Starting HAM PM server..."
echo "Open: http://${HOST}:${PORT}"
# try to open browser (Linux/macOS)
( sleep 1; if command -v xdg-open >/dev/null 2>&1; then xdg-open "http://localhost:${PORT}" >/dev/null 2>&1 || true; elif command -v open >/dev/null 2>&1; then open "http://localhost:${PORT}" >/dev/null 2>&1 || true; fi ) &
exec env PORT="$PORT" HOST="$HOST" node server.js
