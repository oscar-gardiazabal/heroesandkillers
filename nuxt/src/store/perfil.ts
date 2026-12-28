import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import { API_URL } from "@/assets/js/utils";
import usersStore from "@/store/users";
import localesStore from "@/store/locales";

import { Usuario } from "../../../api/src/models/usuario";
import { Criatura } from "../../../api/src/models/criatura";
import { MensajeUsuario } from "../../../api/src/models/mensajeUsuario";

const PROMPT_DISMISSED_KEY = "hk_name_prompt_dismissed";

function isDefaultBotName(name?: string): boolean {
  return !name || /^bot_\d+$/i.test(name.trim());
}

const perfilStore = new Vue({
  name: "PerfilStore",
  data() {
    const data = {
      ligaRefreshKey: 0,
      equipoRefreshKey: 0,
      mensajesRefreshKey: 0,
      perfilRefreshKey: 0,
      usernameOverride: "" as string,
      usernameDialog: {
        model: false,
        dismissed: false,
      },
    };
    return data as typeof data & {
      perfil?: Usuario;
      mensajes?: MensajeUsuario[];
      equipo?: Criatura[];
    }
  },
  computed: {
    division(): number | undefined {
      const perfil = this.perfil;
      return perfil && perfil.division
    },
    usuarioId(): string | undefined {
      const perfil = this.perfil;
      return perfil && perfil.id;
    },
    displayName(): string {
      if (this.usernameOverride) return this.usernameOverride;
      const perfil = this.perfil;
      return (perfil && perfil.username) || "";
    },
  },
  watch: {
    perfil: {
      immediate: true,
      handler(perfil?: Usuario) {
        if (!process.client || !perfil || !perfil.id) return;
        if (this.usernameOverride && perfil.username !== this.usernameOverride) {
          this.usernameOverride = "";
        }
        const dismissedInSession =
          this.usernameDialog.dismissed ||
          (typeof sessionStorage !== "undefined" && sessionStorage.getItem(PROMPT_DISMISSED_KEY) === "1");
        if (!dismissedInSession && isDefaultBotName(perfil.username)) {
          this.usernameDialog.model = true;
        }
      },
    },
  },
  methods: {
    openUsernameDialog(): void {
      this.usernameDialog.model = true;
    },
    dismissUsernameDialog(): void {
      this.usernameDialog.model = false;
      this.usernameDialog.dismissed = true;
      if (process.client && typeof sessionStorage !== "undefined") {
        sessionStorage.setItem(PROMPT_DISMISSED_KEY, "1");
      }
    },
    async saveUsername(rawName: string): Promise<{ ok: boolean; error?: string }> {
      const cleanName = (rawName || "").trim().replace(/\s+/g, " ");
      if (cleanName.length < 2 || cleanName.length > 24) {
        return { ok: false, error: localesStore.t("name.errLength") };
      }
      if (/^bot_/i.test(cleanName)) {
        return { ok: false, error: localesStore.t("name.errBot") };
      }

      const response = await axios.post(
        API_URL + "/usuarios/me",
        { username: cleanName },
        { validateStatus: (status) => status < 500 }
      );
      if (!response) {
        return { ok: false, error: localesStore.t("name.errGeneric") };
      }
      if (response.status >= 400) {
        const serverMsg = typeof response.data === "string" && response.data.trim()
          ? response.data.trim()
          : localesStore.t("name.errInvalid");
        return { ok: false, error: serverMsg };
      }

      const savedName = (response.data && response.data.username) || cleanName;
      this.usernameOverride = savedName;
      if (this.perfil) {
        this.$set(this.perfil, "username", savedName);
      }
      this.usernameDialog.model = false;
      this.usernameDialog.dismissed = true;
      this.ligaRefreshKey += 1;

      const asyncComputed = (this as any).$asyncComputed;
      if (asyncComputed && asyncComputed.perfil && typeof asyncComputed.perfil.update === "function") {
        asyncComputed.perfil.update();
      }
      return { ok: true };
    },
    refreshPerfil(): void {
      this.perfilRefreshKey += 1;
      const ac = (this as any).$asyncComputed;
      if (ac && ac.perfil && typeof ac.perfil.update === "function") {
        ac.perfil.update();
      }
    },
    refreshEquipo(): void {
      this.equipoRefreshKey += 1;
      const ac = (this as any).$asyncComputed;
      if (ac && ac.equipo && typeof ac.equipo.update === "function") {
        ac.equipo.update();
      }
    },
    refreshMensajes(): void {
      this.mensajesRefreshKey += 1;
      const ac = (this as any).$asyncComputed;
      if (ac && ac.mensajes && typeof ac.mensajes.update === "function") {
        ac.mensajes.update();
      }
    },
  },
  asyncComputed: {
    async perfil(): Promise<any> {
      void this.perfilRefreshKey;
      if (!process.client) return;
      const me = usersStore.me;
      if (!me || !me.id) return;
      const response = await axios.get(API_URL + "/usuarios");
      return response && response.data;
    },
    async mensajes(): Promise<any[]> {
      void this.mensajesRefreshKey;
      if (!process.client) return [];
      const me = usersStore.me;
      if (!me || !me.id) return [];
      const response = await axios.get(API_URL + "/mensajes/usuario");
      return (response && response.data) || [];
    },
    async equipo(): Promise<Criatura[] | undefined> {
      void this.equipoRefreshKey;
      if (!process.client) return;
      const me = usersStore.me;
      const usuarioId = this.usuarioId;
      if (!me || !me.id || !usuarioId) return;
      const response = await axios.get(API_URL + "/criaturas/usuario");
      return response && response.data;
    },
  }
})
export default perfilStore;

import("@/assets/js/debug").then(function (imported) {
  imported.moduleDebug(perfilStore);
});