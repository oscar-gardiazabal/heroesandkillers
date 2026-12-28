#!/usr/bin/env bash
set -euo pipefail

PROJECT_NAME="${CF_PAGES_PROJECT:-heroesandkillers}"
SITE_URL="https://${PROJECT_NAME}.pages.dev"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cd "$SCRIPT_DIR"

echo "==> Verificando sesion de Wrangler (Cloudflare)..."
if ! npx --yes wrangler whoami 2>&1 | grep -qi "You are logged in with"; then
  echo "ERROR: No hay sesion activa de Wrangler. Ejecuta 'npx wrangler login' primero." >&2
  exit 2
fi

API_URL="${CF_API_URL:-}"
if [[ -z "$API_URL" ]] && [[ -f "${SCRIPT_DIR}/api/.aws_api_url" ]]; then
  API_URL="$(tr -d ' \t\r\n' < "${SCRIPT_DIR}/api/.aws_api_url")"
fi
if [[ -z "$API_URL" ]]; then
  if ! docker ps --format '{{.Names}}' | grep -qx 'api-api.hak.abc-1'; then
    echo "==> Arrancando contenedor API (api-api.hak.abc-1)..."
    docker start api-api.hak.abc-1 >/dev/null
    sleep 6
  fi
  if docker ps --format '{{.Names}}' | grep -qx 'cloudflared-hak-api'; then
    API_URL="$(docker logs cloudflared-hak-api 2>&1 | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | head -n 1 || true)"
  fi
fi

if [[ -z "$API_URL" ]]; then
  echo "==> Levantando tunel HTTPS (cloudflared-hak-api)..."
  docker rm -f cloudflared-hak-api >/dev/null 2>&1 || true
  docker run -d --name cloudflared-hak-api --network web --restart unless-stopped \
    -v /home/oscar/.local/bin/cloudflared:/usr/local/bin/cloudflared:ro \
    --entrypoint /usr/local/bin/cloudflared nginx:alpine \
    tunnel --no-autoupdate --url http://api-api.hak.abc-1:80 >/dev/null
  for _ in $(seq 1 20); do
    API_URL="$(docker logs cloudflared-hak-api 2>&1 | grep -o 'https://[a-z0-9-]*\.trycloudflare\.com' | head -n 1 || true)"
    [[ -n "$API_URL" ]] && break
    sleep 1
  done
fi

if [[ -z "$API_URL" ]]; then
  echo "ERROR: No se pudo obtener la URL publica de la API." >&2
  exit 1
fi

if ! docker ps --format '{{.Names}}' | grep -qx 'nuxt-hak.abc-1'; then
  echo "==> Arrancando contenedor Nuxt (nuxt-hak.abc-1)..."
  docker start nuxt-hak.abc-1 >/dev/null
  sleep 4
fi

echo "==> Generando build estatico Nuxt (APP_URL=${SITE_URL}, API_URL=${API_URL})..."
docker exec \
  -e NODE_ENV=production \
  -e NUXT_BUILD_DIR=.nuxt-prod \
  -e APP_URL="$SITE_URL" \
  -e API_URL="$API_URL" \
  nuxt-hak.abc-1 sh -c "./node_modules/.bin/nuxt generate && rm -f dist/404.html"

echo "==> Desplegando en Cloudflare Pages (${PROJECT_NAME})..."
CI=true npx --yes wrangler pages project create "$PROJECT_NAME" --production-branch=main --force </dev/null >/dev/null 2>&1 || true
CI=true npx --yes wrangler pages deploy nuxt/dist --project-name="$PROJECT_NAME" --branch=main --commit-dirty=true </dev/null

echo "==> Restaurando modo dev local de nuxt-hak.abc-1..."
docker restart nuxt-hak.abc-1 >/dev/null

echo ""
echo "============================================================"
echo "DESPLIEGUE EN CLOUDFLARE PAGES COMPLETADO"
echo "Web publica: ${SITE_URL}"
echo "API publica: ${API_URL}"
echo "Callback OAuth Google: ${API_URL}/auth/google/callback"
echo "============================================================"
