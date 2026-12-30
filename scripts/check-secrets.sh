#!/usr/bin/env bash
# Scans Git-tracked files for accidentally committed secrets, real env files, or local-only tooling.
# Usage: bash scripts/check-secrets.sh
set -euo pipefail

errors=0

fail() {
  echo "ERROR [check-secrets]: $1" >&2
  errors=$((errors + 1))
}

# 1. Verify no real .env files (only *.example allowed), private keys, dumps, or local tooling are tracked.
tracked_forbidden="$(
  git ls-files | awk '
    /(^|\/)\.env($|\.)/ && !/\.example$/ { print "env file: " $0; next }
    /\.(pem|key|p12|pfx|jks|keystore)$/ && $0 != "apps/mobile/android/app/debug.keystore" { print "key/keystore: " $0; next }
    /\.(dump|sql\.gz|bak)$/ { print "backup/dump: " $0; next }
    /^(\.aws|\.codex|\.agents|docs\/\.agents)\// { print "local tooling dir: " $0; next }
    $0 == "AGENTS.md" || $0 == "skills-lock.json" || $0 == "docs/skills-lock.json" { print "local tooling file: " $0; next }
    /^artifacts\// { print "build artifact: " $0; next }
  '
)"
if [[ -n "$tracked_forbidden" ]]; then
  fail "Se encontraron archivos prohibidos rastreados por Git:"
  printf '%s\n' "$tracked_forbidden" | sed 's/^/  /' >&2
fi

# 2. Scan tracked text files for high-confidence secret signatures.
secret_pattern='(AKIA[0-9A-Z]{16}|ASIA[0-9A-Z]{16}|pk\.eyJ[A-Za-z0-9_-]{10,}|sk\.eyJ[A-Za-z0-9_-]{10,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|AIza[0-9A-Za-z_-]{35}|xox[baprs]-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)'
matches="$(git grep -n -I -E "$secret_pattern" -- ':!pnpm-lock.yaml' ':!scripts/check-secrets.sh' || true)"
if [[ -n "$matches" ]]; then
  fail "Se detectaron posibles firmas de secretos en archivos rastreados:"
  printf '%s\n' "$matches" >&2
fi

if (( errors > 0 )); then
  exit 1
fi

echo "OK [check-secrets]: sin archivos prohibidos ni firmas de secretos en $(git ls-files | wc -l) archivos rastreados."
