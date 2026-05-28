#!/usr/bin/env bash

set -e

mkdir -p /srv/tiendita/tunnels

start_tunnel() {

  NAME=$1
  URL=$2

  while true
  do

    echo ""
    echo "======================================="
    echo "[CF] Starting tunnel for $NAME"
    echo "======================================="

    TMP_LOG=$(mktemp)

    cloudflared tunnel --url "$URL" > "$TMP_LOG" 2>&1 &

    PID=$!

    URL_RESULT=""

    while [ -z "$URL_RESULT" ]
    do
      sleep 1

      URL_RESULT=$(grep -o 'https://[-a-zA-Z0-9]*\.trycloudflare\.com' "$TMP_LOG" | head -n 1 || true)

      if ! kill -0 $PID 2>/dev/null; then
        echo "[CF] Tunnel for $NAME died before URL"
        break
      fi
    done

    if [ -n "$URL_RESULT" ]; then

      echo ""
      echo "[CF] $NAME URL:"
      echo "$URL_RESULT"

      echo "$URL_RESULT" > /srv/tiendita/tunnels/$NAME.txt
    fi

    wait $PID || true

    echo ""
    echo "[CF] Tunnel for $NAME died. Restarting in 5s..."

    sleep 5

  done
}

start_tunnel admin http://localhost:5173 &
start_tunnel support http://localhost:5176 &
start_tunnel driver http://localhost:5174 &
start_tunnel tracking http://localhost:5177 &

wait
