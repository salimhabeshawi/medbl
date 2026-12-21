#!/usr/bin/env bash
# Read-only production-safe security smoke test.
# Usage: bash scripts/security-smoke.sh https://medbl.et
set -euo pipefail

BASE="${1:-https://medbl.et}"
FAIL=0

check_header() {
  local header="$1"
  local headers="$2"
  if echo "$headers" | grep -qi "^${header}:"; then
    echo "PASS header: $header"
  else
    echo "FAIL header missing: $header"
    FAIL=1
  fi
}

echo "=== Security Smoke Check: $BASE ==="
HEADERS="$(curl -sSI -L --max-time 10 "$BASE/")"

check_header "strict-transport-security" "$HEADERS"
check_header "x-content-type-options" "$HEADERS"
check_header "referrer-policy" "$HEADERS"
check_header "permissions-policy" "$HEADERS"
check_header "x-frame-options" "$HEADERS"
if echo "$HEADERS" | grep -qi "^x-powered-by:"; then
  echo "FAIL: X-Powered-By header exposed"
  FAIL=1
else
  echo "PASS: X-Powered-By absent"
fi

for path in "/.well-known/security.txt" "/robots.txt" "/sitemap.xml" "/api/health"; do
  CODE="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "${BASE}${path}")"
  if [ "$CODE" = "200" ]; then
    echo "PASS 200: $path"
  else
    echo "FAIL ($CODE): $path"
    FAIL=1
  fi
done

for path in "/moderate" "/profile" "/favorites" "/my-submissions" "/submit"; do
  CODE="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "${BASE}${path}")"
  if [ "$CODE" = "307" ] || [ "$CODE" = "302" ] || [ "$CODE" = "308" ]; then
    echo "PASS redirect ($CODE): $path"
  else
    echo "FAIL expected redirect, got $CODE: $path"
    FAIL=1
  fi
done

CODE_404="$(curl -sS -o /dev/null -w '%{http_code}' --max-time 10 "${BASE}/poems/00000000-0000-0000-0000-000000000000")"
if [ "$CODE_404" = "404" ]; then
  echo "PASS 404 on unknown poem id"
else
  echo "FAIL expected 404, got $CODE_404 on unknown poem id"
  FAIL=1
fi

exit "$FAIL"
