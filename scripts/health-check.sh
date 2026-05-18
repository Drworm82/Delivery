#!/usr/bin/env bash
# health-check.sh — validate all services are reachable
# Usage: ./scripts/health-check.sh

PASS=0
FAIL=0
BASE="http://192.168.1.86"

check() {
  local desc="$1" url="$2" expect="$3"
  local result
  result=$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "$url" 2>/dev/null)
  if [ "$result" = "$expect" ]; then
    echo "  ✅ PASS: $desc ($result)"
    PASS=$((PASS + 1))
  else
    echo "  ❌ FAIL: $desc (expected $expect, got $result)"
    FAIL=$((FAIL + 1))
  fi
}

echo ""
echo "=== Health Check $(date) ==="
echo ""

check "Backend root"        "$BASE:3000/"          200
check "Version endpoint"    "$BASE:3000/version"   200
check "Admin frontend"      "$BASE:5173/"          200
check "Driver frontend"     "$BASE:5174/"          200
check "Support frontend"    "$BASE:5175/"          200

echo ""
echo "=== Result: $PASS passed, $FAIL failed ==="
exit $FAIL
