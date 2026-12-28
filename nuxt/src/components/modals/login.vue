<template>
  <v-dialog v-model="loginDialog.model" max-width="380px">
    <div class="contenedor login-modal">
      <div class="titulo login-modal-head">
        <span>Heroes &amp; Killers</span>
        <button
          type="button"
          class="login-modal-close"
          :aria-label="$t('login.close')"
          @click="hideLoginDialog"
        >
          <v-icon small>mdi-close</v-icon>
        </button>
      </div>

      <div class="login-modal-body">
        <div class="login-emblem">
          <v-icon>mdi-sword-cross</v-icon>
        </div>

        <h2 class="login-title">{{ $t("login.title") }}</h2>
        <p class="login-desc">
          {{ $t("login.desc") }}
        </p>

        <button
          type="button"
          class="login-google-btn"
          :disabled="!!loading"
          @click.stop.prevent="login('google')"
        >
          <v-icon small>mdi-google</v-icon>
          <span>{{ loading === 'google' ? $t("login.opening") : $t("login.google") }}</span>
        </button>

        <button
          v-if="showApple"
          type="button"
          class="login-apple-btn"
          :disabled="!!loading"
          @click.stop.prevent="loginWithApple"
        >
          <v-icon small>mdi-apple</v-icon>
          <span>{{ loading === 'apple' ? $t("login.openingApple") : $t("login.apple") }}</span>
        </button>

        <p v-if="errorMsg" class="login-error">{{ errorMsg }}</p>

        <nuxt-link
          to="/privacidad"
          class="login-privacy-link"
          @click.native="hideLoginDialog"
        >
          {{ $t("account.privacy") }}
        </nuxt-link>
      </div>
    </div>
  </v-dialog>
</template>

<script lang="ts">
import _window from "@/libraries/window";
import Vue from "@/libraries/vue";

import { persistent } from "@/assets/js/storage";
import { isIOSNative } from "@/libraries/native";

import routesStore from "@/store/routes";
import localesStore from "@/store/locales";
import usersStore from "@/store/users";

export default Vue.extend({
  name: "Login",
  data() {
    const data = {
      loading: false as string | false,
      errorMsg: "",
    };
    return data as typeof data & {};
  },
  computed: {
    routePage: () => routesStore.page,
    lang: () => localesStore.lang,
    loginDialog: () => usersStore.loginDialog,
    me: () => usersStore.me,
    showApple(): boolean {
      return isIOSNative();
    },
  },
  mounted() {
    if (typeof window !== "undefined") {
      window.addEventListener("hk:browser-finished", this.onBrowserFinished);
    }
  },
  beforeDestroy() {
    if (typeof window !== "undefined") {
      window.removeEventListener("hk:browser-finished", this.onBrowserFinished);
    }
  },
  watch: {
    "loginDialog.model"(open: boolean): void {
      if (!open) {
        this.loading = false;
        this.errorMsg = "";
      }
    },
    me(val: any): void {
      if (val && val.id) {
        this.loading = false;
      }
    },
  },
  methods: {
    onBrowserFinished(): void {
      this.loading = false;
    },
    hideLoginDialog(): void {
      usersStore.loginDialog.model = false;
    },
    async login(driver: string): Promise<void> {
      this.loading = driver;
      this.errorMsg = "";
      persistent.setItem("login_driver", driver);

      try {
        const success = await usersStore.loginWeb(driver);
        if (!success) this.loading = false;
      } catch (_) {
        this.loading = false;
      }
    },
    async loginWithApple(): Promise<void> {
      this.loading = "apple";
      this.errorMsg = "";
      persistent.setItem("login_driver", "apple");

      try {
        const success = await usersStore.loginApple();
        if (!success) {
          this.errorMsg = this.$t("login.appleError") as string;
        }
      } catch (_) {
        this.errorMsg = this.$t("login.appleError") as string;
      } finally {
        this.loading = false;
      }
    },
  },
});
</script>

<style scoped>
.login-modal {
  margin-bottom: 0 !important;
}

.login-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.login-modal-close {
  background: transparent;
  border: none;
  color: #1c1309;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  padding: 2px;
}

.login-modal-body {
  padding: 22px 20px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 12px;
}

.login-emblem {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(212, 166, 74, 0.14);
  border: 1px solid rgba(255, 213, 107, 0.45);
}

.login-emblem .v-icon {
  color: var(--hk-gold-bright) !important;
  font-size: 26px !important;
}

.login-title {
  margin: 0;
  color: var(--hk-gold-bright);
  font-size: 18px;
  font-weight: 700;
}

.login-desc {
  margin: 0;
  color: var(--hk-text-muted);
  font-size: 13px;
  line-height: 1.5;
}

.login-google-btn {
  margin-top: 6px;
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid #ffd87d;
  background: linear-gradient(180deg, #dfb04d 0%, #b88424 100%);
  color: #1c1309;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: filter 140ms ease, transform 100ms ease;
}

.login-google-btn .v-icon {
  color: #1c1309 !important;
}

.login-google-btn:hover:not(:disabled) {
  filter: brightness(1.08);
}

.login-google-btn:disabled,
.login-apple-btn:disabled {
  opacity: 0.65;
  cursor: default;
}

.login-apple-btn {
  width: 100%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px 16px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: #0c0c0d;
  color: #ffffff;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: filter 140ms ease;
}

.login-apple-btn .v-icon {
  color: #ffffff !important;
}

.login-apple-btn:hover:not(:disabled) {
  filter: brightness(1.15);
}

.login-error {
  margin: 0;
  color: #ff8a80;
  font-size: 12px;
  font-weight: 600;
}

.login-privacy-link {
  margin-top: 2px;
  font-size: 12px;
  color: var(--hk-text-muted);
  text-decoration: underline;
}
</style>