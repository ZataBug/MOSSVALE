#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if [ -f /tmp/mossvale-server.pid ] && kill -0 "$(cat /tmp/mossvale-server.pid)" 2>/dev/null; then
  exit 0
fi
nohup npm run dev > /tmp/mossvale-server.log 2>&1 &
echo $! > /tmp/mossvale-server.pid
