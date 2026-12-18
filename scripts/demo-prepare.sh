#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
COMPOSE_FILE="$ROOT_DIR/infrastructure/docker/docker-compose.demo.yml"
ENV_FILE="$ROOT_DIR/.env.demo"
MOBILE_ENV="$ROOT_DIR/apps/mobile/.env"
cd "$ROOT_DIR"

read_env_value() {
  local name="$1"
  if [[ -f "$ENV_FILE" ]]; then
    sed -n "s/^${name}=//p" "$ENV_FILE" | head -n 1
  fi
}

server_ip="${1:-${DEMO_SERVER_IP:-}}"
if [[ -z "$server_ip" ]] && command -v ip >/dev/null 2>&1; then
  server_ip="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i=1; i<=NF; i++) if ($i == "src") {print $(i+1); exit}}')"
fi
if [[ -z "$server_ip" ]] && command -v hostname >/dev/null 2>&1; then
  server_ip="$(hostname -I 2>/dev/null | tr ' ' '\n' | awk 'NF && $1 !~ /^127\./ {print; exit}')"
fi
if [[ ! "$server_ip" =~ ^([0-9]{1,3}\.){3}[0-9]{1,3}$ ]]; then
  echo "No pude detectar una IPv4 LAN. Ejecute: bash scripts/demo-prepare.sh <IP_LAN_DE_LA_LAPTOP>" >&2
  exit 1
fi
IFS=. read -r octet1 octet2 octet3 octet4 <<< "$server_ip"
for octet in "$octet1" "$octet2" "$octet3" "$octet4"; do
  if (( 10#$octet > 255 )); then
    echo "La dirección indicada no es una IPv4 válida: $server_ip" >&2
    exit 1
  fi
done
if [[ "$server_ip" == 127.* || "$server_ip" == 0.* ]]; then
  echo "Use la IPv4 de la interfaz Wi-Fi/Ethernet, no localhost: $server_ip" >&2
  exit 1
fi

for command_name in docker pnpm openssl; do
  if ! command -v "$command_name" >/dev/null 2>&1; then
    echo "Falta el comando requerido: $command_name" >&2
    exit 1
  fi
done

android_sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$android_sdk" ]]; then
  for candidate in /home/samuelcuero/.local/android-sdk /opt/android-sdk "$HOME/Android/Sdk"; do
    if [[ -x "$candidate/platform-tools/adb" ]]; then
      android_sdk="$candidate"
      break
    fi
  done
fi
if [[ -z "$android_sdk" || ! -x "$android_sdk/platform-tools/adb" ]]; then
  echo "No encuentro el Android SDK. Instálelo y defina ANDROID_HOME; el proyecto requiere Android SDK 36 y NDK 27.1.12297006." >&2
  exit 1
fi
if [[ -z "${JAVA_HOME:-}" ]]; then
  if [[ -x /home/samuelcuero/.local/jdk-17/bin/java ]]; then
    export JAVA_HOME=/home/samuelcuero/.local/jdk-17
  else
    echo "Defina JAVA_HOME con JDK 17 antes de compilar el APK." >&2
    exit 1
  fi
fi
export ANDROID_HOME="$android_sdk"
export ANDROID_SDK_ROOT="$android_sdk"
export PATH="$ANDROID_HOME/platform-tools:$PATH"

management_key="$(read_env_value MANAGEMENT_API_KEY)"
postgres_password="$(read_env_value POSTGRES_PASSWORD)"
mapbox_token="${NEXT_PUBLIC_MAPBOX_TOKEN:-$(read_env_value NEXT_PUBLIC_MAPBOX_TOKEN)}"
management_key="${management_key:-$(openssl rand -hex 32)}"
postgres_password="${postgres_password:-$(openssl rand -hex 32)}"

cat > "$ENV_FILE.tmp" <<EOF
DEMO_SERVER_IP=$server_ip
DEMO_API_ORIGIN=http://$server_ip:4001/api/v1
DEMO_WEB_ORIGIN=http://$server_ip:3000
MANAGEMENT_API_KEY=$management_key
POSTGRES_PASSWORD=$postgres_password
NEXT_PUBLIC_MAPBOX_TOKEN=$mapbox_token
EOF
mv "$ENV_FILE.tmp" "$ENV_FILE"
chmod 600 "$ENV_FILE"

cat > "$MOBILE_ENV" <<EOF
SCTF_MOBILE_API_URL=http://$server_ip:4001/api/v1
SCTF_MOBILE_ALLOW_HTTP=true
EOF
chmod 600 "$MOBILE_ENV"

docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" config --quiet
docker compose --env-file "$ENV_FILE" -f "$COMPOSE_FILE" up -d --build --wait

(
  cd "$ROOT_DIR/apps/mobile/android"
  ./gradlew assembleRelease --console=plain
)

APK_SOURCE="$ROOT_DIR/apps/mobile/android/app/build/outputs/apk/release/app-release.apk"
APK_DEST="$ROOT_DIR/artifacts/demo/SCTF-demo.apk"
if [[ ! -f "$APK_SOURCE" ]]; then
  echo "Gradle terminó, pero no encontré el APK esperado: $APK_SOURCE" >&2
  exit 1
fi
mkdir -p "$(dirname "$APK_DEST")"
cp "$APK_SOURCE" "$APK_DEST"

echo "Demo disponible en http://$server_ip:3000"
echo "API y telemetría: http://$server_ip:4001/api/v1"
echo "APK para instalar: $APK_DEST"
echo "Conecte teléfono y laptop a la misma Wi-Fi; permita ubicación precisa, segundo plano y notificaciones en Android."
