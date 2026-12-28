import _window from "@/libraries/window";
import LocalStorage from "@/libraries/LocalStorage";
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import { isNativeApp, openExternalUrl, signInWithApple } from "@/libraries/native";

import storage, { persistent } from "@/assets/js/storage";
import { timeout, stringify, API_URL } from "@/assets/js/utils";
import { error } from "@/assets/js/exceptions";
import { isCrawler } from '@/assets/js/device';
import { silentReport } from "@/assets/js/report";

import routesStore from "@/store/routes";
import swal from "sweetalert";

const usersStore = new Vue({
  name: "UsersStore",
  data() {
    const data = {
      loading: false,
      homePage: routesStore.homePage,
      loginDialog: {
        model: false,
        social: ""
      }
    };
    return data as typeof data & {
      me?: any | undefined | false;
      meId?: string;
    };
  },
  computed: {
    admin(): boolean {
      const me = this.me;
      return !!me && "112113313111247916905" == me.id;
    },
    email(): string {
      const me = this.me;
      if (!me) return "";
      return this.userEmail(me);
    },
    username(): string {
      const me = this.me;
      if (!me) return "";
      return me.name;
    },
  },
  asyncComputed: {
    async me(): Promise<any | false | undefined> {
      if (!process.client) return;

      // WAIT AXIOS LOAD (PREVENT IMPORT LOOP)
      await timeout(1);

      let Authorization = await persistent.getItem("Authorization");

      if (!Authorization) {
        try {
          Authorization = await getAuthorization();
        } catch (e) {
          console.log("getAuthorization catch", e);
        }
      }

      // AUTHORIZATION
      if (Authorization) {
        try {
          const response = await axios.get(API_URL + "/users/me", { headers: { Authorization } });
          const me = response && response.data;
          if (me) return me;
        } catch (e) {
          console.log("http.get catch", e);
        }
      }

      const storageMe = await storage.get(API_URL + "/users/me", "Object");
      if (storageMe) return storageMe;

      return false;
    },
    meId: {
      async get(): Promise<number | undefined> {
        if (!process.client) return;

        const me = this.me;
        if (me && me.id) return me.id;

        const persistentID = await persistent.getItem("user_id");
        if (persistentID) return Number(persistentID);
      },
      default: LocalStorage.getItem("me_id")
    }
  },
  watch: {
    me: {
      immediate: true,
      async handler(me?: any | false, prevMe?: any | false) {
        if (me && this.loginDialog.model) {
          Vue.set(this.loginDialog, "model", false);
        }

        // PERSISTENT meId
        if (me && me.id) {
          persistent.setItem("user_id", "" + me.id)
        }
      }
    }
  },
  methods: {
    async user(userId: string): Promise<any | undefined> {
      if (!userId) return;
      const response = await axios.get(API_URL + "/users/" + userId);
      return response && response.data;
    },
    userName(user: any): string {
      if (!user) return "";
      if (user.name) return user.name;
      return "";
    },
    userIdName(userId: string): Promise<string | undefined> {
      const getUser = this.user;
      const userName = this.userName;

      return new Promise(function (resolve) {
        getUser(userId).then((user) => {
          const name = user && userName(user);
          resolve(name);
        });
      });
    },
    userEmail(user: any): string {
      if (!user) return "";
      const userEmail = user.email;
      if (userEmail) return userEmail;
      return "";
    },
    async reset(Authorization?: string): Promise<any | undefined> {
      console.log("reset", Authorization);
      let userResponse;

      const headers: any = { "cache-control": "max-age=0, no-cache, no-store, private" }
      if (Authorization) headers.Authorization = Authorization;

      try {
        userResponse = await axios.get(API_URL + "/users/me", { headers });
      } catch (e) {
        silentReport(e);
      }

      if (!userResponse) {
        console.log("!userResponse");
        return;
      }

      if (!userResponse.data) {
        console.log("!userResponse.data", userResponse);
        return;
      }

      const me = userResponse.data;
      if (!me.id) {
        silentReport("!me.id", { response: userResponse.data });
        console.log("!me.id", userResponse.data);
        return;
      }
      console.log("me", me);

      if (me && stringify(me) != stringify(this.me)) {
        this.me = me;
      }

      return me;
    },
    ////////////////////////////////////////////////////////////////////////////
    // LOGIN METHODS
    async checkLogin(): Promise<void> {
      const me = this.me;
      const login = this.login;

      if (me) return;

      const logged = await login();
      if (logged) return;

      return new Promise(function () { }); // UNRESOLVE PROMISE
    },
    async login(): Promise<boolean> {
      console.warn("login");
      const reset = this.reset;

      if (usersStore.me) {
        return true;
      }

      // PREVET SHOW LOGIN TO CRAWLER
      if (!process.client || isCrawler()) {
        return false;
      }

      const Authorization = await getAuthorization();
      if (Authorization) {
        const me = await reset();
        if (me && me.id) {
          return true;
        }
      }

      Vue.set(this.loginDialog, "model", true);
      return false;
    },
    async loginWeb(driver: string): Promise<boolean> {
      driver = driver || "google";
      if (isNativeApp()) {
        const nativeUrl = API_URL + "/auth/" + driver + "?platform=app";
        const opened = await openExternalUrl(nativeUrl);
        if (opened) return true;
      }

      const location = _window.location;
      if (!location) return false;

      initWebAuthListeners();

      const origin = location.origin || "";
      const url = API_URL + "/auth/" + driver + (origin ? "?origin=" + encodeURIComponent(origin) : "");

      const popup = window.open(url, "hk_oauth_popup");
      if (!popup) {
        location.href = url;
      }

      return true;
    },
    async loginApple(): Promise<boolean> {
      const appleAuth = await signInWithApple();
      if (!appleAuth || !appleAuth.identityToken) {
        return false;
      }

      const response = await axios.post(
        API_URL + "/auth/apple",
        {
          identityToken: appleAuth.identityToken,
          givenName: appleAuth.givenName || undefined,
          familyName: appleAuth.familyName || undefined,
        },
        { validateStatus: (status) => status < 500 }
      );
      const token = response && response.data && response.data.access_token;
      if (!token) {
        return false;
      }

      const Authorization = "Bearer " + token;
      axios.defaults.headers.Authorization = Authorization;
      axios.defaults.headers.common.Authorization = Authorization;
      await persistent.setItem("Authorization", Authorization);
      await this.reset(Authorization);
      return true;
    },
    async logout(showLoginModal = true): Promise<void> {
      console.log("logout");

      // CLEAN 'axios'
      delete axios.defaults.headers.Authorization;
      if (axios.defaults.headers.common) {
        delete axios.defaults.headers.common.Authorization;
      }

      const promises: Promise<any>[] = [];

      promises.push(storage.remove(API_URL + "/users/me"));
      promises.push(storage.remove(API_URL + "/usuarios"));

      // CLEAN 'LocalStorage'
      promises.push(persistent.removeItem("login_driver"));
      promises.push(persistent.removeItem("Authorization"));
      promises.push(persistent.removeItem("access_token"));
      promises.push(persistent.removeItem("user_id"));

      await Promise.all(promises);

      this.me = false;
      Vue.set(this.loginDialog, "model", Boolean(showLoginModal));
    }
  }
});
export default usersStore;

import("@/assets/js/debug").then(function (imported) {
  imported.moduleDebug(usersStore);
});

////////////////////////////////////////////////////////////////////////////////
// PRIVATE METHODS

let webAuthListenersRegistered = false;

function isTrustedSameOriginEvent(event: MessageEvent): boolean {
  if (!process.client || typeof window === "undefined") return false;
  try {
    const g = window as any;
    if ("Origin" in g && g.Origin && typeof g.Origin.from === "function") {
      let senderOrigin;
      try {
        senderOrigin = g.Origin.from(event);
      } catch (_) {
        senderOrigin = g.Origin.from(event.origin);
      }
      return Boolean(senderOrigin && senderOrigin.isSameOrigin(g.Origin.from(window.location.href)));
    }
    const candidateUrl = new URL(String(event.origin || ""));
    const trustedUrl = new URL(window.location.href);
    return candidateUrl.origin !== "null" && candidateUrl.origin === trustedUrl.origin;
  } catch (_) {
    return false;
  }
}

async function applyIncomingAuthToken(accessToken: string): Promise<void> {
  if (!accessToken || typeof accessToken !== "string") return;
  const Authorization = accessToken.startsWith("Bearer ") ? accessToken : "Bearer " + accessToken;
  axios.defaults.headers.Authorization = Authorization;
  if (axios.defaults.headers.common) {
    axios.defaults.headers.common.Authorization = Authorization;
  }
  await persistent.setItem("Authorization", Authorization);
  await usersStore.reset(Authorization);
}

function initWebAuthListeners(): void {
  if (webAuthListenersRegistered || !process.client || typeof window === "undefined") return;
  webAuthListenersRegistered = true;

  window.addEventListener("message", (e: MessageEvent) => {
    if (!isTrustedSameOriginEvent(e)) return;
    const data = e.data;
    if (data && data.action === "access_token" && typeof data.token === "string") {
      applyIncomingAuthToken(data.token);
    }
  });

  window.addEventListener("storage", (e: StorageEvent) => {
    if (e.key === "Authorization" && e.newValue) {
      applyIncomingAuthToken(e.newValue);
    }
  });

  if (typeof BroadcastChannel !== "undefined") {
    try {
      const bc = new BroadcastChannel("hk_auth");
      bc.onmessage = (e: MessageEvent) => {
        const data = e && e.data;
        if (data && data.action === "access_token" && typeof data.token === "string") {
          applyIncomingAuthToken(data.token);
        }
      };
    } catch (_) {}
  }
}

if (process.client) {
  initWebAuthListeners();
}

async function getAuthorization(driver?: string | null, accessToken?: string | null): Promise<string> {
  driver = driver || await persistent.getItem("login_driver");
  accessToken = accessToken || await persistent.getItem("access_token");

  if (!driver || !accessToken) return "";

  usersStore.loading = true;
  const authorized = await resolveAuthorization(driver, accessToken);
  usersStore.loading = false;

  return authorized;
}

async function resolveAuthorization(driver: string, accessToken?: string | null): Promise<string> {
  const Authorization = "Bearer " + accessToken;
  await loginResponse(Authorization, driver);
  return Authorization;
}

async function loginResponse(Authorization: string, driver: string): Promise<void> {
  if (!Authorization) {
    await error("missing Authorization", { driver, Authorization });
    return;
  }

  axios.defaults.headers.Authorization = Authorization;
  axios.defaults.headers.common.Authorization = Authorization;
  await persistent.setItem("Authorization", Authorization);

  const logged = await usersStore.reset(Authorization);
  if (!logged) {
    await silentReport("not logged", { driver, Authorization });
    await usersStore.logout();
    swal("Error al hacer login, por favor intenta de nuevo");
    return
  }

  Vue.set(usersStore.loginDialog, "model", false);
  Vue.set(usersStore.loginDialog, "social", driver);
}