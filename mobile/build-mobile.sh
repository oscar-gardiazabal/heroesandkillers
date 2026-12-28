#!/usr/bin/env bash
set -euo pipefail

TARGET="${1:-android-apk}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "${SCRIPT_DIR}/.." && pwd)"

APP_URL="${APP_URL:-https://heroesandkillers.pages.dev}"
API_URL="${HAK_API_URL:-${CF_API_URL:-}}"

if [[ -z "$API_URL" ]] && [[ -f "${ROOT_DIR}/api/.aws_api_url" ]]; then
  API_URL="$(tr -d ' \t\r\n' < "${ROOT_DIR}/api/.aws_api_url")"
fi

if [[ -z "$API_URL" ]]; then
  if docker ps --format '{{.Names}}' 2>/dev/null | grep -qx 'cloudflared-hak-api'; then
    API_URL="$(docker logs cloudflared-hak-api 2>&1 | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | head -n 1 || true)"
  fi
fi

if [[ -z "$API_URL" ]]; then
  API_URL="https://api.heroesandkillers.com"
fi

if [[ "$API_URL" == *"trycloudflare.com"* ]]; then
  echo "ADVERTENCIA: API_URL usa un tunel temporal ($API_URL). Para Google Play / App Store usa una URL fija mediante HAK_API_URL=https://api.tudominio.com" >&2
fi

echo "==> 1/4 Compilando Nuxt estatico (CAPACITOR_BUILD=true, APP_URL=${APP_URL}, API_URL=${API_URL})..."
if ! docker ps --format '{{.Names}}' 2>/dev/null | grep -qx 'nuxt-hak.abc-1'; then
  docker start nuxt-hak.abc-1 >/dev/null 2>&1 && sleep 4 || true
fi
docker exec \
  -e NODE_ENV=production \
  -e NUXT_BUILD_DIR=.nuxt-mobile \
  -e CAPACITOR_BUILD=true \
  -e APP_URL="$APP_URL" \
  -e API_URL="$API_URL" \
  nuxt-hak.abc-1 sh -c "./node_modules/.bin/nuxt generate && rm -f dist/404.html"

echo "==> 2/4 Sincronizando assets web en Capacitor (${TARGET})..."
cd "$SCRIPT_DIR"
case "$TARGET" in
  sync)
    npx cap sync
    exit 0
    ;;
  ios-sync)
    npx cap sync ios
    exit 0
    ;;
  android-apk|android-release-apk|android-aab)
    npx cap sync android
    ;;
  *)
    echo "Uso: $0 [sync|ios-sync|android-apk|android-release-apk|android-aab]" >&2
    exit 1
    ;;
esac

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
export ANDROID_SDK_ROOT="${ANDROID_SDK_ROOT:-$ANDROID_HOME}"
if [[ ! -d "$ANDROID_HOME" ]]; then
  echo "ERROR: No se encontro Android SDK en $ANDROID_HOME" >&2
  exit 1
fi

if [[ -z "${ANDROID_KEYSTORE_PATH:-}" ]] && [[ -f "${SCRIPT_DIR}/android/keystore/signing.env" ]]; then
  # shellcheck disable=SC1091
  source "${SCRIPT_DIR}/android/keystore/signing.env"
fi

echo "==> 3/4 Compilando Android con Gradle (${TARGET})..."
cd "${SCRIPT_DIR}/android"
chmod +x ./gradlew

case "$TARGET" in
  android-apk)
    ./gradlew assembleDebug
    OUT_FILE="${SCRIPT_DIR}/android/app/build/outputs/apk/debug/app-debug.apk"
    ;;
  android-release-apk)
    ./gradlew assembleRelease
    OUT_FILE="${SCRIPT_DIR}/android/app/build/outputs/apk/release/app-release.apk"
    [[ -f "$OUT_FILE" ]] || OUT_FILE="${SCRIPT_DIR}/android/app/build/outputs/apk/release/app-release-unsigned.apk"
    ;;
  android-aab)
    ./gradlew bundleRelease
    OUT_FILE="${SCRIPT_DIR}/android/app/build/outputs/bundle/release/app-release.aab"
    ;;
esac

echo "==> 4/4 Build completado: ${OUT_FILE}"
ls -lh "$OUT_FILE"
