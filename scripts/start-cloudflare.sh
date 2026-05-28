#!/usr/bin/env bash

set -e

cloudflared tunnel --url http://127.0.0.1:80 --no-autoupdate &

CF_PID=$!

echo "[INFO] cloudflared PID: $CF_PID"

sleep 10

/srv/tiendita/scripts/update-runtime-config.sh

wait $CF_PID
