#!/usr/bin/env bash
# check-services.sh — lightweight service health monitoring
# Runs health checks, logs failures locally.
# Usage: ./scripts/check-services.sh

BASE="http://192.168.1.86"
LOG_DIR="/srv/tiendita/logs"
LOG_FILE="${LOG_DIR}/service-alerts.log"

mkdir -p "$LOG_DIR"

echo "=== Service Check $(date) ==="
echo "=== Service Check $(date) ===" >> "$LOG_FILE"

ALL_PASS=true

check() {
  local desc="$1" url="$2" expect="$3"
  local result
  result=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$url" 2>/dev/null)
  if [ "$result" != "$expect" ]; then
    echo "  ❌ FAIL: $desc (expected $expect, got $result)"
    echo "[FAIL] $(date) $desc — expected $expect, got $result" >> "$LOG_FILE"
    ALL_PASS=false
  else
    echo "  ✅ PASS: $desc ($result)"
  fi
}

check "Backend root"        "$BASE:3000/"          200
check "Version endpoint"    "$BASE:3000/version"   200
check "Admin frontend"      "$BASE:5173/"          200
check "Driver frontend"     "$BASE:5174/"          200
check "Support frontend"    "$BASE:5175/"          200

if $ALL_PASS; then
  echo "✅ All services healthy"
  echo "[OK] $(date) All services healthy" >> "$LOG_FILE"
  exit 0
else
  echo "❌ Some services failed — check $LOG_FILE"
  exit 1
fi
