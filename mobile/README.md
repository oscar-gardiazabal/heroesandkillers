# Heroes & Killers — Mobile Apps (Google Play & App Store)

Arquitectura móvil unificada sobre **Capacitor 7** aislada en `mobile/` para mantener `nuxt/` en Node 12 / Webpack 4 sin conflictos de dependencias ni duplicación de código UI.

## Arquitectura clave

- **Bundle ID / Application ID:** `com.heroesandkillers.app`
- **Deep Link OAuth:** `com.heroesandkillers.app://logged?access_token=...`
- **Puente único en Nuxt:** [nuxt/src/libraries/native.ts](../nuxt/src/libraries/native.ts) + [nuxt/src/plugins/native.ts](../nuxt/src/plugins/native.ts) usan `window.Capacitor.Plugins` directamente (sin dependencias npm de Capacitor dentro de `nuxt/`).
- **Google OAuth en nativo:** [users.ts](../nuxt/src/store/users.ts) abre `@capacitor/browser` (`Chrome Custom Tabs` / `ASWebAuthenticationSession`) contra `GET ${API_URL}/auth/google?platform=app`, evitando el bloqueo de WebView de Google (`disallowed_useragent`). El callback de [authController.ts](../api/src/controllers/authController.ts) redirige a `com.heroesandkillers.app://logged?access_token=...`, lo que dispara `appUrlOpen` en la app y cierra el navegador automáticamente.
- **Sign in with Apple (obligatorio por Apple Guideline 4.8):** visible automáticamente en iOS nativo en [login.vue](../nuxt/src/components/modals/login.vue), respaldado por `@capacitor-community/apple-sign-in`, el capability `App.entitlements`, y verificación JWT criptográfica (`RS256` contra `appleid.apple.com/auth/keys`) en `POST /auth/apple` ([appleAuth.ts](../api/src/libs/appleAuth.ts)).
- **Requisitos obligatorios de tienda:**
  - **Eliminación de cuenta in-app:** `DELETE /usuarios/me` ([usuariosController.ts](../api/src/controllers/usuariosController.ts)) invocado desde el modal de cuenta ([nombre-jugador.vue](../nuxt/src/components/modals/nombre-jugador.vue)).
  - **Política de privacidad pública:** `/privacidad` ([privacidad.vue](../nuxt/src/pages/privacidad.vue)).

## Compilar en local (Linux -> Android)

> **URL fija en AWS:** la API está desplegada en `https://hmpfdhzx52.execute-api.us-east-1.amazonaws.com` (guardada en [api/.aws_api_url](../api/.aws_api_url)). Tanto `deploy-cloudflare.sh` como `mobile/build-mobile.sh` leen esa URL automáticamente.

```bash
chmod +x mobile/build-mobile.sh

# APK de pruebas (debug)
./mobile/build-mobile.sh android-apk

# Android App Bundle (.aab) firmado para Google Play
ANDROID_KEYSTORE_PATH=/ruta/a/upload.keystore \
ANDROID_KEYSTORE_PASS=... \
ANDROID_KEY_ALIAS=... \
ANDROID_KEY_PASS=... \
ANDROID_VERSION_CODE=1 \
ANDROID_VERSION_NAME=1.0.0 \
./mobile/build-mobile.sh android-aab
```

## Publicación y actualización automática por API (`scripts/publish-stores.js`)

El script [scripts/publish-stores.js](scripts/publish-stores.js) usa la **Google Play Android Publisher API v3** y la **Apple App Store Connect API v1** (sin librerías externas; Node >= 20) para sincronizar textos (`es-ES` y `en-US`), iconos, capturas de [store-assets](store-assets), datos de revisión y binarios `.aab` / `.ipa`.

```bash
cd mobile

# Sincronizar fichas y gráficos en ambas tiendas
node scripts/publish-stores.js --play --apple

# Solo Google Play (o solo texto)
npm run publish:play
node scripts/publish-stores.js --play --text-only

# Subir nuevo .aab a Internal Testing (borrador)
node scripts/publish-stores.js --play --aab=android/app/build/outputs/bundle/release/app-release.aab --track=internal

# Subir nuevo .ipa a App Store Connect
node scripts/publish-stores.js --apple --ipa=/ruta/App.ipa --version=1.0 --build=1
```

Variables opcionales de credenciales (si no se pasan, usa las rutas locales configuradas en la máquina):
- `PLAY_SERVICE_ACCOUNT_PATH` (JSON de cuenta de servicio Google Play)
- `ASC_API_KEY_PATH`, `ASC_API_KEY_ID`, `ASC_API_KEY_ISSUER_ID` (clave `.p8` de App Store Connect)

## Compilar iOS (macOS / GitHub Actions / Codemagic)

Al estar en Linux sin Xcode local, tienes dos pipelines listos en la nube para generar y subir el `.ipa` a App Store Connect:
1. **Codemagic ([codemagic.yaml](../codemagic.yaml)):** workflow `heroesandkillers-ios` (`mac_mini_m2`) conectado a la integración `app_store_connect` (reutiliza la clave `AuthKey_R85FWDP766.p8`, Key ID `R85FWDP766`, Issuer ID `8f77e07c-8738-416d-9a4c-c4356158a549`, Team `WMQ5486XY9`).
2. **GitHub Actions ([.github/workflows/mobile-build.yml](../.github/workflows/mobile-build.yml)):** compila `.aab` en `ubuntu-latest` y `.ipa` en `macos-15`. Con `upload_appstore: true` usa:
   - App Store Provisioning Profile ya creado y guardado localmente en `mobile/ios/signing/Heroes_and_Killers_App_Store.mobileprovision` (`Heroes and Killers App Store`, UUID `620aca3f-a8ab-4a16-a5e5-b9c85daf70cd`, certificado `DK8FJK2B62`).
   - Capability **Sign In with Apple** (`APPLE_ID_AUTH`) activa en Apple Developer para `com.heroesandkillers.app` (`LKU96LU5V5`).
3. En Google Play Console y App Store Connect la URL de Privacidad publicada es `https://heroesandkillers.pages.dev/privacidad`.
