#!/usr/bin/env bash
# Generates the root .env.aws used by the AWS test environment (docker-compose.aws.yml).
# Usage: bash scripts/aws/aws-prepare-env.sh <ELASTIC_IP> [AMPLIFY_WEB_URL] [ACME_EMAIL]
# Existing secrets in .env.aws are preserved so reruns (for example after you know the Amplify URL) do not rotate them.
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENV_FILE="$ROOT_DIR/.env.aws"

elastic_ip="${1:-}"
web_url="${2:-}"
acme_email="${3:-}"

if [[ ! "$elastic_ip" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]]; then
  echo "Uso: bash scripts/aws/aws-prepare-env.sh <ELASTIC_IP> [AMPLIFY_WEB_URL] [ACME_EMAIL]" >&2
  exit 1
fi
IFS=. read -r o1 o2 o3 o4 <<< "$elastic_ip"
for octet in "$o1" "$o2" "$o3" "$o4"; do
  if (( 10#$octet > 255 )); then echo "IPv4 inválida: $elastic_ip" >&2; exit 1; fi
done
if ! command -v openssl > /dev/null 2>&1; then echo "Falta el comando requerido: openssl" >&2; exit 1; fi

read_env_value() {
  if [[ -f "$ENV_FILE" ]]; then sed -n "s/^$1=//p" "$ENV_FILE" | head -n 1; fi
}

web_url="${web_url:-$(read_env_value WEB_ORIGIN)}"
web_url="${web_url:-http://localhost:3000}"
web_url="${web_url%/}"
acme_email="${acme_email:-$(read_env_value ACME_EMAIL)}"
if [[ -z "$acme_email" ]]; then echo "Indique ACME_EMAIL (tercer argumento) la primera vez." >&2; exit 1; fi

api_domain="${elastic_ip//./-}.sslip.io"
management_key="$(read_env_value MANAGEMENT_API_KEY)"
postgres_password="$(read_env_value POSTGRES_PASSWORD)"
management_key="${management_key:-$(openssl rand -hex 32)}"
postgres_password="${postgres_password:-$(openssl rand -hex 32)}"
timescale_image="$(read_env_value TIMESCALE_IMAGE)"
timescale_image="${timescale_image:-timescale/timescaledb:2.28.3-pg15}"

umask 077
cat > "$ENV_FILE.tmp" <<EOF
API_DOMAIN=$api_domain
ACME_EMAIL=$acme_email
WEB_ORIGIN=$web_url
POSTGRES_PASSWORD=$postgres_password
MANAGEMENT_API_KEY=$management_key
SEED_ON_START=true
TIMESCALE_IMAGE=$timescale_image
EOF
mv "$ENV_FILE.tmp" "$ENV_FILE"
chmod 600 "$ENV_FILE"

echo "Archivo generado: $ENV_FILE (modo 600, ignorado por git)"
echo
echo "Variables de entorno para AWS Amplify (Hosting > Environment variables):"
echo "  AMPLIFY_MONOREPO_APP_ROOT=apps/web"
echo "  SCTF_API_URL=https://$api_domain/api/v1"
echo "  ALLOW_TEMP_MANAGEMENT_AUTH=true"
echo "  NEXT_PUBLIC_MAPBOX_TOKEN=<su token de Mapbox, opcional>"
echo "  MANAGEMENT_API_KEY=<valor de MANAGEMENT_API_KEY en $ENV_FILE>"
echo
echo "La clave de gestión no se imprime. Para verla localmente: grep '^MANAGEMENT_API_KEY=' .env.aws"
