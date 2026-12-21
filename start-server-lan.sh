#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
export HOST=0.0.0.0
export PORT=${PORT:-3000}
echo "Starting HAM PM server (LAN mode)..."
echo "Local: http://localhost:${PORT}"
echo "LAN:   http://<IP-may-chu>:${PORT}"
exec node server.js
