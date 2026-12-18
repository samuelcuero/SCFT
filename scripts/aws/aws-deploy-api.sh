#!/usr/bin/env bash
# Deploys the SCTF API + TimescaleDB + Caddy to the EC2 test instance over SSH.
#
# Usage: SCTF_AWS_HOST=ubuntu@<ELASTIC_IP> SCTF_AWS_SSH_KEY=~/.ssh/sctf-test.pem \
#        bash scripts/aws/aws-deploy-api.sh [--ref <git-ref>]
#
# Default: ships the CURRENT working tree (tracked + untracked files that are not git-ignored), so you can test
#          changes before committing. .env files are never part of the tarball (they are git-ignored).
# --ref:   ships exactly the committed content of <git-ref> (git archive), for example --ref deploy/aws-test.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="$ROOT_DIR/.env.aws"
cd "$ROOT_DIR"

host="${SCTF_AWS_HOST:-}"
key="${SCTF_AWS_SSH_KEY:-}"
ref=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --ref) ref="${2:-}"; shift 2 ;;
    *) echo "Argumento desconocido: $1" >&2; exit 1 ;;
  esac
done

if [[ -z "$host" || -z "$key" ]]; then
  echo "Defina SCTF_AWS_HOST (ubuntu@<ELASTIC_IP>) y SCTF_AWS_SSH_KEY (ruta del .pem)." >&2
  exit 1
fi
if [[ ! -f "$key" ]]; then echo "No existe la llave SSH: $key" >&2; exit 1; fi
if [[ ! -f "$ENV_FILE" ]]; then echo "Falta $ENV_FILE. Ejecute scripts/aws/aws-prepare-env.sh primero." >&2; exit 1; fi
for command_name in ssh scp tar git curl; do
  command -v "$command_name" > /dev/null 2>&1 || { echo "Falta el comando requerido: $command_name" >&2; exit 1; }
done

ssh_options=(-i "$key" -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=30)
api_domain="$(sed -n 's/^API_DOMAIN=//p' "$ENV_FILE" | head -n 1)"
bundle="$(mktemp /tmp/sctf-aws-XXXXXX.tar.gz)"
trap 'rm -f "$bundle"' EXIT

if [[ -n "$ref" ]]; then
  echo "==> Empaquetando commit '$ref'"
  git archive --format=tar.gz -o "$bundle" "$ref"
else
  if [[ -n "$(git status --porcelain)" ]]; then
    echo "AVISO: el árbol de trabajo tiene cambios sin confirmar; se desplegará tal como está en disco." >&2
    echo "       Amplify compila desde GitHub, así que confirme y publique los mismos cambios en deploy/aws-test." >&2
  fi
  echo "==> Empaquetando el árbol de trabajo (sin archivos ignorados por git)"
  git ls-files -z --cached --others --exclude-standard | tar --null --ignore-failed-read -T - -czf "$bundle"
fi

echo "==> Subiendo código a $host"
ssh "${ssh_options[@]}" "$host" 'mkdir -p ~/sctf && rm -rf ~/sctf/src && mkdir -p ~/sctf/src'
ssh "${ssh_options[@]}" "$host" 'tar xz -C ~/sctf/src' < "$bundle"
scp "${ssh_options[@]}" "$ENV_FILE" "$host:~/sctf/.env.aws" > /dev/null
ssh "${ssh_options[@]}" "$host" 'chmod 600 ~/sctf/.env.aws'

echo "==> Construyendo y levantando contenedores (la primera vez tarda varios minutos)"
ssh "${ssh_options[@]}" "$host" 'cd ~/sctf/src && docker compose --env-file ~/sctf/.env.aws -f infrastructure/aws/docker-compose.aws.yml up -d --build --wait && docker image prune -f > /dev/null'

echo "==> Verificando https://$api_domain/api/v1/health/ready"
for attempt in $(seq 1 24); do
  if curl -fsS --max-time 10 "https://$api_domain/api/v1/health/ready" > /tmp/sctf-aws-health.json 2> /dev/null; then
    cat /tmp/sctf-aws-health.json; echo
    echo "API disponible: https://$api_domain/api/v1 (Swagger: https://$api_domain/docs)"
    exit 0
  fi
  echo "   intento $attempt/24: aún sin respuesta (certificado TLS en emisión o API iniciando)"
  sleep 5
done
echo "La API no respondió por HTTPS. Revise: ssh ... 'docker compose -f ~/sctf/src/infrastructure/aws/docker-compose.aws.yml logs --tail=100'" >&2
exit 1
