#!/usr/bin/env bash

set -e

LOG_FILE="/home/worm/.pm2/logs/cloudflare-error.log"

URL=$(grep -o 'https://[-a-zA-Z0-9]*\.trycloudflare\.com' "$LOG_FILE" | tail -n 1)

if [ -z "$URL" ]; then
  echo "[ERROR] No tunnel URL found"
  exit 1
fi

echo "[INFO] Latest tunnel URL:"
echo "$URL"

tee /var/www/tiendita/runtime-config.json > /dev/null <<EOC
{
  "apiUrl": "${URL}/api"
}
EOC

echo "[OK] runtime-config.json updated"
