#!/usr/bin/env bash

set -e

CONFIG_ROOT="/srv/tiendita/frontend"

while true
do

  echo ""
  echo "======================================="
  echo "[CF] Starting new Quick Tunnel..."
  echo "======================================="

  TMP_LOG=$(mktemp)

  cloudflared tunnel \
    --url http://localhost:80 \
    > "$TMP_LOG" 2>&1 &

  CF_PID=$!

  echo "[CF] PID: $CF_PID"

  URL=""

  while [ -z "$URL" ]
  do
    sleep 1

    URL=$(grep -o 'https://[-a-zA-Z0-9]*\.trycloudflare\.com' "$TMP_LOG" | head -n 1 || true)

    if ! kill -0 $CF_PID 2>/dev/null; then
      echo "[CF] cloudflared died before URL was acquired"
      break
    fi
  done

  if [ -n "$URL" ]; then

    echo ""
    echo "[CF] Tunnel URL:"
    echo "$URL"
    echo ""

    find "$CONFIG_ROOT" -name "config.json" \
      -exec sed -i "s|https://.*trycloudflare.com|$URL/api|g" {} \;

    echo "[CF] config.json files updated"

    date > /srv/tiendita/current-tunnel.txt
    echo "$URL" >> /srv/tiendita/current-tunnel.txt

  fi

  wait $CF_PID || true

  echo ""
  echo "[CF] Tunnel died. Restarting in 5s..."
  echo ""

  sleep 5

done
