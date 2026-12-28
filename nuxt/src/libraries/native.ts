import _window from "@/libraries/window";

export const APP_SCHEME = "com.heroesandkillers.app";
export const APP_AUTH_CALLBACK_URL = APP_SCHEME + "://logged";

export interface AppleAuthResponse {
  identityToken: string;
  authorizationCode?: string | null;
  email?: string | null;
  givenName?: string | null;
  familyName?: string | null;
  user?: string | null;
}

interface CapacitorLike {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: Record<string, any>;
}

let bridgeInitialized = false;

function getCapacitor(): CapacitorLike | null {
  const win = _window as any;
  if (!win || !win.Capacitor) return null;
  return win.Capacitor as CapacitorLike;
}

function getPlugin(name: string): any {
  const cap = getCapacitor();
  if (!cap || !cap.Plugins) return null;
  return cap.Plugins[name] || null;
}

export function isNativeApp(): boolean {
  const cap = getCapacitor();
  if (!cap) return false;
  if (typeof cap.isNativePlatform === "function") {
    return Boolean(cap.isNativePlatform());
  }
  const platform = typeof cap.getPlatform === "function" ? cap.getPlatform() : "web";
  return platform === "ios" || platform === "android";
}

export function getNativePlatform(): "ios" | "android" | "web" {
  if (!isNativeApp()) return "web";
  const cap = getCapacitor();
  const raw = cap && typeof cap.getPlatform === "function" ? cap.getPlatform() : "web";
  if (raw === "ios" || raw === "android") return raw;
  return "web";
}

export function isIOSNative(): boolean {
  return getNativePlatform() === "ios";
}

export function isAndroidNative(): boolean {
  return getNativePlatform() === "android";
}

export async function openExternalUrl(url: string): Promise<boolean> {
  const browser = getPlugin("Browser");
  if (!browser || typeof browser.open !== "function") {
    return false;
  }
  try {
    await browser.open({
      url,
      presentationStyle: "popover",
      toolbarColor: "#1a130c",
    });
    return true;
  } catch (err) {
    console.warn("native openExternalUrl failed", err);
    return false;
  }
}

export async function closeExternalBrowser(): Promise<void> {
  const browser = getPlugin("Browser");
  if (!browser || typeof browser.close !== "function") return;
  try {
    await browser.close();
  } catch (_) {}
}

export async function signInWithApple(): Promise<AppleAuthResponse | null> {
  const apple = getPlugin("SignInWithApple");
  if (!apple || typeof apple.authorize !== "function") {
    return null;
  }
  const raw = await apple.authorize({
    clientId: APP_SCHEME,
    redirectURI: "",
    scopes: "email name",
  });
  const payload = raw && raw.response ? raw.response : raw;
  if (!payload || !payload.identityToken) {
    return null;
  }
  return {
    identityToken: payload.identityToken,
    authorizationCode: payload.authorizationCode || null,
    email: payload.email || null,
    givenName: payload.givenName || null,
    familyName: payload.familyName || null,
    user: payload.user || null,
  };
}

function extractQueryParams(rawUrl: string): Record<string, string> {
  const out: Record<string, string> = {};
  if (!rawUrl) return out;
  const qIndex = rawUrl.indexOf("?");
  if (qIndex === -1) return out;
  const hashIndex = rawUrl.indexOf("#", qIndex);
  const query = rawUrl.slice(qIndex + 1, hashIndex === -1 ? undefined : hashIndex);
  const parts = query.split("&");
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;
    const eq = part.indexOf("=");
    const k = decodeURIComponent(eq === -1 ? part : part.slice(0, eq));
    const v = eq === -1 ? "" : decodeURIComponent(part.slice(eq + 1).replace(/\+/g, " "));
    out[k] = v;
  }
  return out;
}

export function initNativeBridge(options: {
  router: any;
  onAuthToken: (token: string, redirect?: string) => Promise<void>;
}): void {
  if (bridgeInitialized || !isNativeApp()) return;
  bridgeInitialized = true;

  const platform = getNativePlatform();
  if (typeof document !== "undefined" && document.documentElement) {
    document.documentElement.classList.add("hk-native", "hk-native-" + platform);
  }

  const statusBar = getPlugin("StatusBar");
  if (statusBar) {
    try {
      if (typeof statusBar.setStyle === "function") {
        statusBar.setStyle({ style: "DARK" }).catch(() => {});
      }
      if (isAndroidNative()) {
        if (typeof statusBar.setOverlaysWebView === "function") {
          statusBar.setOverlaysWebView({ overlay: false }).catch(() => {});
        }
        if (typeof statusBar.setBackgroundColor === "function") {
          statusBar.setBackgroundColor({ color: "#1a130c" }).catch(() => {});
        }
      }
    } catch (_) {}
  }

  const splashScreen = getPlugin("SplashScreen");
  if (splashScreen && typeof splashScreen.hide === "function") {
    setTimeout(() => {
      splashScreen.hide().catch(() => {});
    }, 150);
  }

  const browserPlugin = getPlugin("Browser");
  if (browserPlugin && typeof browserPlugin.addListener === "function") {
    browserPlugin.addListener("browserFinished", () => {
      if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
        window.dispatchEvent(new CustomEvent("hk:browser-finished"));
      }
    });
  }

  const appPlugin = getPlugin("App");
  if (!appPlugin || typeof appPlugin.addListener !== "function") return;

  const handleAuthDeepLink = async (rawUrl?: string) => {
    const url = rawUrl ? String(rawUrl) : "";
    if (!url) return;
    const params = extractQueryParams(url);
    if (params.access_token) {
      await closeExternalBrowser();
      await options.onAuthToken(params.access_token, params.redirect);
    }
  };

  if (typeof appPlugin.getLaunchUrl === "function") {
    appPlugin
      .getLaunchUrl()
      .then((launch: { url?: string } | undefined) => {
        if (launch && launch.url) {
          return handleAuthDeepLink(launch.url);
        }
      })
      .catch(() => {});
  }

  appPlugin.addListener("appUrlOpen", async (event: { url?: string }) => {
    await handleAuthDeepLink(event && event.url);
  });

  if (isAndroidNative()) {
    appPlugin.addListener("backButton", () => {
      if (typeof document !== "undefined") {
        const closeBtn = document.querySelector(
          ".v-dialog--active .login-modal-close, .v-dialog--active .name-modal-close, .v-dialog--active button[aria-label]"
        ) as HTMLElement | null;
        if (closeBtn) {
          closeBtn.click();
          return;
        }
      }

      const router = options.router;
      const currentName =
        router && router.currentRoute && router.currentRoute.name
          ? String(router.currentRoute.name)
          : "";
      if (router && currentName && currentName !== "index" && window.history.length > 1) {
        router.back();
        return;
      }

      if (typeof appPlugin.minimizeApp === "function") {
        appPlugin.minimizeApp().catch(() => {});
      }
    });
  }
}
