#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"
echo "Starting HAM PM server..."
echo "Open: http://localhost:${PORT:-3000}"
exec node server.js
