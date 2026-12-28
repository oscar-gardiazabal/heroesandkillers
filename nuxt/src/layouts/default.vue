<template>
  <v-app id="layout--default">
    <v-app-bar app flat height="52" class="appbar">
      <div v-if="perfil" id="oro" class="hud-pill hud-gold">
        <v-icon small>mdi-gold</v-icon>
        <span>{{ oro }}</span>
      </div>
      <nuxt-link
        v-else-if="$route.name !== 'index'"
        to="/"
        class="hud-pill hud-player"
        style="text-decoration: none"
      >
        <v-icon small>mdi-arrow-left</v-icon>
        <span>{{ $t("nav.home") }}</span>
      </nuxt-link>

      <v-spacer />

      <div v-if="!isIntroRoute" class="hud-title">
        {{ pageTitle }}
      </div>

      <v-spacer v-if="!isIntroRoute" />

      <div class="hud-right">
        <button
          v-if="canInstallApp"
          type="button"
          class="hud-pill hud-install"
          :title="$t('hud.installAppTitle')"
          @click="installApp"
        >
          <v-icon small>mdi-cellphone-arrow-down</v-icon>
          <span>{{ $t("hud.installApp") }}</span>
        </button>

        <button
          type="button"
          class="hud-pill hud-lang"
          :title="$t('hud.switchLang')"
          :aria-label="$t('hud.switchLang')"
          @click="toggleLang"
        >
          <v-icon small>mdi-translate</v-icon>
          <span>{{ currentLang.toUpperCase() }}</span>
        </button>

        <button
          v-if="perfil"
          type="button"
          class="hud-pill hud-player"
          :title="$t('hud.renameTitle')"
          :aria-label="$t('hud.renameTitle')"
          @click="abrirModalNombre"
        >
          <v-icon small>mdi-account-edit</v-icon>
          <span>{{ playerName }}</span>
        </button>

        <button
          v-else
          type="button"
          class="hud-pill hud-player"
          :title="$t('hud.signInTitle')"
          :aria-label="$t('hud.signInTitle')"
          @click="abrirLogin"
        >
          <v-icon small>{{ isIOS ? "mdi-login" : "mdi-google" }}</v-icon>
          <span>{{ $t("hud.signIn") }}</span>
        </button>

        <nuxt-link
          v-if="perfil"
          id="iconoEstadisticas"
          class="hud-pill"
          style="text-decoration: none"
          to="/estadisticas"
        >
          <span class="hud-label">{{ $t("hud.rank") }}</span>
          <span id="posicion">{{ posicion || "-" }}</span>
        </nuxt-link>

        <nuxt-link
          v-if="perfil"
          class="hud-pill"
          style="text-decoration: none"
          :title="$t('nav.messages')"
          :aria-label="$t('nav.messages')"
          to="/mensajes"
        >
          <v-icon small>mdi-forum</v-icon>
          <span v-if="mensajesCount > 0">{{ mensajesCount }}</span>
        </nuxt-link>
      </div>
    </v-app-bar>

    <v-main>
      <div v-if="isOffline" class="offline-banner">
        <v-icon small>mdi-wifi-off</v-icon>
        <span>{{ $t("hud.offline") }}</span>
      </div>
      <div
        class="page-shell"
        :class="{
          'page-shell--wide': isBattleRoute,
          'page-shell--flush': isIntroRoute,
        }"
      >
        <nuxt keep-alive />
      </div>
    </v-main>

    <v-bottom-navigation v-if="perfil" app dark grow height="58" class="bottom-navigation">
      <v-btn to="/" exact>
        <span>{{ $t("nav.league") }}</span>
        <v-icon>mdi-view-list</v-icon>
      </v-btn>

      <!-- <div
          id="iconoConstruccion"
          class="icono"
          style="background-image: url(../img/interfaz/iconos/construccion.png)"
        >
          <span>Construcci�n</span>
        </div> -->

      <v-btn to="/equipo">
        <span>{{ $t("nav.squad") }}</span>
        <v-icon>mdi-account-multiple</v-icon>
      </v-btn>

      <v-btn to="/academia">
        <span>{{ $t("nav.academy") }}</span>
        <v-icon>mdi-account-child</v-icon>
      </v-btn>

      <v-btn to="/batallas">
        <span>{{ $t("nav.battles") }}</span>
        <v-icon>mdi-sword-cross</v-icon>
      </v-btn>

      <v-btn to="/mazmorras">
        <span>{{ $t("nav.dungeons") }}</span>
        <v-icon>mdi-plus-thick</v-icon>
      </v-btn>
    </v-bottom-navigation>

    <client-only>
      <LoginDialog />
      <DetalleCriatura />
      <NombreJugadorDialog />
    </client-only>
  </v-app>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";

import LoginDialog from "@/components/modals/login.vue";
import DetalleCriatura from "@/components/modals/detalle-criatura.vue";
import NombreJugadorDialog from "@/components/modals/nombre-jugador.vue";

import perfilStore from "@/store/perfil";
import usersStore from "@/store/users";
import localesStore from "@/store/locales";
import { isNativeApp, isIOSNative } from "@/libraries/native";

export default Vue.extend({
  name: "DefaultLayout",
  components: {
    LoginDialog,
    DetalleCriatura,
    NombreJugadorDialog,
  },
  data() {
    const data = {
      menu: false,
      deferredPrompt: null as any,
      isStandalone: false,
      isNative: false,
      isIOS: false,
      isOffline: false,
    };
    return data as typeof data & {};
  },
  mounted() {
    if (typeof window !== "undefined") {
      this.isNative = isNativeApp();
      this.isIOS = isIOSNative();
      const mql = window.matchMedia && window.matchMedia("(display-mode: standalone)");
      this.isStandalone = Boolean(
        (mql && mql.matches) || (window.navigator as any).standalone
      );
      this.isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
      window.addEventListener("beforeinstallprompt", this.onBeforeInstallPrompt);
      window.addEventListener("appinstalled", this.onAppInstalled);
      window.addEventListener("online", this.onNetworkChange);
      window.addEventListener("offline", this.onNetworkChange);
    }
  },
  beforeDestroy() {
    if (typeof window !== "undefined") {
      window.removeEventListener("beforeinstallprompt", this.onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", this.onAppInstalled);
      window.removeEventListener("online", this.onNetworkChange);
      window.removeEventListener("offline", this.onNetworkChange);
    }
  },
  computed: {
    canInstallApp(): boolean {
      return !this.isNative && !this.isStandalone && Boolean(this.deferredPrompt);
    },
    perfil: () => perfilStore.perfil,
    mensajes: () => perfilStore.mensajes,
    posicion(): number | string {
      const perfil = this.perfil;
      if (!perfil) return "";
      return perfil.posicion;
    },
    oro(): number {
      const perfil = this.perfil;
      if (!perfil) return 0;
      return perfil.oro || 0;
    },
    currentLang(): string {
      return localesStore.currentLang;
    },
    playerName(): string {
      return perfilStore.displayName || this.$t("hud.player");
    },
    mensajesCount(): number {
      const mensajes = this.mensajes;
      const perfil = this.perfil;
      if (!mensajes || !perfil) return 0;
      return mensajes.filter((m: any) => m && m.receptor === perfil.id && !m.leido).length;
    },
    isBattleRoute(): boolean {
      const name = String(this.$route.name || "");
      return name.indexOf("batallas") === 0;
    },
    isIntroRoute(): boolean {
      const name = String(this.$route.name || "");
      return name === "index" && !this.perfil;
    },
    pageTitle(): string {
      const name = String(this.$route.name || "");
      if (name === "index" && !this.perfil) {
        return this.$t("nav.home");
      }
      const titles: Record<string, string> = {
        index: this.$t("nav.league"),
        equipo: this.$t("nav.squad"),
        academia: this.$t("nav.academy"),
        batallas: this.$t("nav.battles"),
        "batallas-id": this.$t("nav.battles"),
        mazmorras: this.$t("nav.dungeons"),
        alineacion: this.$t("nav.lineup"),
        "contacto-id": this.$t("nav.club"),
        estadisticas: this.$t("nav.stats"),
        mensajes: this.$t("nav.messages"),
        privacidad: this.$t("nav.privacy"),
      };
      return titles[name] || name.replace(/-/g, " ");
    },
  },
  methods: {
    abrirModalNombre(): void {
      perfilStore.openUsernameDialog();
    },
    abrirLogin(): void {
      usersStore.login();
    },
    toggleLang(): void {
      localesStore.toggleLang();
    },
    onNetworkChange(): void {
      this.isOffline = typeof navigator !== "undefined" && navigator.onLine === false;
    },
    onBeforeInstallPrompt(e: any): void {
      e.preventDefault();
      this.deferredPrompt = e;
    },
    onAppInstalled(): void {
      this.deferredPrompt = null;
      this.isStandalone = true;
    },
    async installApp(): Promise<void> {
      const promptEvent = this.deferredPrompt;
      if (!promptEvent) return;
      this.deferredPrompt = null;
      promptEvent.prompt();
      try {
        await promptEvent.userChoice;
      } catch (_) {}
    },
  },
});
</script>

<style>
#layout--default .appbar {
  padding-top: env(safe-area-inset-top, 0px) !important;
  height: calc(52px + env(safe-area-inset-top, 0px)) !important;
}
#layout--default .v-toolbar__content {
  padding-inline: 14px;
}
#layout--default .v-main {
  padding-top: calc(52px + env(safe-area-inset-top, 0px)) !important;
}
#layout--default .bottom-navigation {
  padding-bottom: env(safe-area-inset-bottom, 0px) !important;
  height: calc(58px + env(safe-area-inset-bottom, 0px)) !important;
}
.offline-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 6px 14px;
  background: rgba(169, 50, 38, 0.92);
  border-bottom: 1px solid rgba(255, 213, 107, 0.35);
  color: #fff6e6;
  font-size: 12px;
  font-weight: 700;
}
.offline-banner .v-icon {
  color: #fff6e6 !important;
}
.page-shell {
  max-width: 1220px;
  margin-inline: auto;
  padding: 16px 14px 28px;
}
.page-shell--wide {
  max-width: 1428px;
}
.page-shell--flush {
  max-width: none;
  padding: 0;
}
</style>

<style scoped>
.appbar {
  background: linear-gradient(180deg, #2a2016 0%, #1a130c 100%) !important;
  border-bottom: 1px solid rgba(212, 166, 74, 0.4) !important;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45) !important;
}

.hud-title {
  color: #ffd56b;
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.hud-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.hud-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(212, 166, 74, 0.35);
  color: #f4ead5;
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}

#oro.hud-gold {
  background: rgba(212, 166, 74, 0.14);
  border-color: rgba(255, 213, 107, 0.45);
  color: #ffd56b;
  font-size: 15px;
}

.hud-player {
  cursor: pointer;
  max-width: 170px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.hud-lang {
  cursor: pointer;
  font-size: 12px;
  letter-spacing: 0.04em;
}

.hud-install {
  cursor: pointer;
  font-size: 12px;
  background: rgba(212, 166, 74, 0.14);
  border-color: rgba(255, 213, 107, 0.45);
  color: #ffd56b;
}

.hud-player:hover,
.hud-lang:hover,
.hud-install:hover {
  border-color: rgba(255, 213, 107, 0.7);
  background: rgba(212, 166, 74, 0.14);
}

.hud-label {
  color: #c2b297;
  font-weight: 500;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

#posicion {
  color: #ffd56b;
  font-size: 15px;
}

.bottom-navigation {
  background: linear-gradient(180deg, #211911 0%, #16100b 100%) !important;
  border-top: 1px solid rgba(212, 166, 74, 0.38) !important;
  box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.45) !important;
}

.bottom-navigation >>> .v-btn {
  color: #b5a489 !important;
  min-width: 56px;
  height: 100% !important;
}

.bottom-navigation >>> .v-btn .v-icon {
  color: inherit !important;
}

.bottom-navigation >>> .v-btn--active {
  color: #ffd56b !important;
  background: rgba(212, 166, 74, 0.12);
  box-shadow: inset 0 2px 0 #ffd56b;
}
</style>