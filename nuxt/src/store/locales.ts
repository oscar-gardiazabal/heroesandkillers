import Vue from "@/libraries/vue";
import { languageFlags, getLocale } from '@/plugins/i18n';
import { persistent } from "@/assets/js/storage";
import { detectBrowserLang, SupportedLang, translate } from "@/locales/messages";

import { localeMatch } from "@/assets/js/utils";
import { moduleDebug } from "@/assets/js/debug"

import routesStore from "@/store/routes";

const LANG_STORAGE_KEY = "hk_lang";

function resolveInitialLang(): SupportedLang {
  if (typeof localStorage !== "undefined") {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "es" || saved === "en") return saved;
  }
  return detectBrowserLang();
}

const localesStore = new Vue({
  name: "LocalesStore",
  data() {
    const initial = resolveInitialLang();
    return {
      routeLocale: undefined as string | undefined,
      lang: initial,
      currentLang: initial as SupportedLang,
      languageDialog: {
        model: false,
        locale: ""
      }
    };
  },
  computed: {
    route: () => routesStore.route,
    locale(): string {
      const routeLocale = this.routeLocale;
      const defaultLocale = getLocale();
      console.log("locales locale", routeLocale, ":", defaultLocale);

      if ("undefined" == typeof routeLocale) return "";

      // VALIDATE
      if (!localeMatch(routeLocale)) {
        return defaultLocale;
      }

      return routeLocale || "";
    },
  },
  watch: {
    // route: {
    //   immediate: true,
    //   handler(route) {
    //     console.log("locales watch route", route);
    //     this.updateRoute(route);
    //   }
    // },
    // locale: {
    //   immediate: true,
    //   handler(locale?: string) {
    //     console.log("locales watch locale", locale);
    //     if (!locale) return;
    //     this.updateLocale(locale);
    //   }
    // },
    // routeLocale: {
    //   // immediate: true, // LET i18n FIRST
    //   async handler(routeLocale: string | undefined) {
    //     const route = this.route;
    //     const defaultLocale = getLocale();

    //     if ("undefined" == typeof routeLocale) return;

    //     if (!localeMatch(routeLocale)) {
    //       const fullPath = route.fullPath;
    //       const path = "/" + defaultLocale + fullPath
    //       routerReplace(path);
    //     }
    //   }
    // }
  },
  methods: {
    setLang(lang: SupportedLang): void {
      const normalized: SupportedLang = lang === "en" ? "en" : "es";
      this.currentLang = normalized;
      this.lang = normalized;
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(LANG_STORAGE_KEY, normalized);
      }
      persistent.setItem("language", normalized);
      if (typeof document !== "undefined" && document.documentElement) {
        document.documentElement.lang = normalized;
      }
    },
    toggleLang(): void {
      this.setLang(this.currentLang === "es" ? "en" : "es");
    },
    t(key: string, params?: Record<string, string | number>): string {
      return translate(this.currentLang, key, params);
    },
    updateRoute(route): void {
      if (!route || !route.params) return;
      const routeLocale = route.params.locale;
      if (routeLocale === this.routeLocale) return;
      this.routeLocale = routeLocale;
    },
    updateLocale(locale: string): void {
      console.log("locales updateLocale", locale);

      const localeArr = locale.split("-");
      const lang = localeArr[0];

      if (this.lang != lang) {
        this.lang = lang;
      }
    },
    localePath(path: string, locale?: string): string {
      locale = locale || this.locale || "es";
      const pathname = "/" == path[0] ? path : "/" + path;
      return "/" + locale + pathname;
    },
    localeFlag(locale?: string): string {
      locale = locale || localesStore.locale || "";

      if (languageFlags[locale]) {
        return languageFlags[locale].flag;
      }

      const lang = localesStore.lang;

      // LANG ONLY ('es' NOT EXISTS)
      if (languageFlags[lang]) {
        return languageFlags[lang].flag;
      }

      return "";
    }
  }
});

export default localesStore;
Vue.prototype.$t = function (key: string, params?: Record<string, string | number>): string {
  return localesStore.t(key, params);
};
if (typeof document !== "undefined" && document.documentElement) {
  document.documentElement.lang = localesStore.currentLang;
}
moduleDebug(localesStore);