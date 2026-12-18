#!/usr/bin/env bash
# Runs the SCTF smoke test (migrations + API + every web page) from inside the API container on EC2.
# Usage: SCTF_AWS_HOST=ubuntu@<ELASTIC_IP> SCTF_AWS_SSH_KEY=~/.ssh/sctf-test.pem \
#        SCTF_WEB_URL=https://deploy-aws-test.<id>.amplifyapp.com [SCTF_WEB_BASIC_AUTH=user:password] \
#        bash scripts/aws/aws-smoke.sh
set -euo pipefail

host="${SCTF_AWS_HOST:-}"
key="${SCTF_AWS_SSH_KEY:-}"
web_url="${SCTF_WEB_URL:-}"
if [[ -z "$host" || -z "$key" || -z "$web_url" ]]; then
  echo "Defina SCTF_AWS_HOST, SCTF_AWS_SSH_KEY y SCTF_WEB_URL (y SCTF_WEB_BASIC_AUTH si la web tiene contraseña)." >&2
  exit 1
fi

# Credentials travel on stdin, never on the command line (which would show up in process listings).
{
  printf 'export SCTF_WEB_URL=%q\n' "$web_url"
  printf 'export SCTF_WEB_BASIC_AUTH=%q\n' "${SCTF_WEB_BASIC_AUTH:-}"
  cat <<'REMOTE'
if [ -z "$SCTF_WEB_BASIC_AUTH" ]; then unset SCTF_WEB_BASIC_AUTH; fi
docker exec -i -e SCTF_WEB_URL -e SCTF_WEB_BASIC_AUTH -e SCTF_API_URL=http://127.0.0.1:4001/api/v1 sctf-aws-api \
  pnpm --filter @sctf/database smoke
REMOTE
} | ssh -i "$key" -o StrictHostKeyChecking=accept-new "$host" 'bash -s'
