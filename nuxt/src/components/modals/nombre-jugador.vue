<template>
  <v-dialog v-model="dialogOpen" max-width="400px" persistent>
    <div class="contenedor name-modal">
      <div class="titulo name-modal-head">
        <span>{{ isBotDefault ? $t("name.chooseTitle") : $t("name.editTitle") }}</span>
        <button
          type="button"
          class="name-modal-close"
          :aria-label="$t('common.close')"
          @click="cerrar"
        >
          <v-icon small>mdi-close</v-icon>
        </button>
      </div>

      <form class="name-modal-body" @submit.prevent="guardar">
        <p class="name-modal-desc">
          {{ isBotDefault ? $t("name.chooseDesc") : $t("name.editDesc") }}
        </p>

        <label for="playerNameInput" class="name-modal-label">{{ $t("name.label") }}</label>
        <input
          id="playerNameInput"
          v-model="draftName"
          type="text"
          maxlength="24"
          class="name-modal-input"
          :placeholder="$t('name.placeholder')"
          autofocus
        />

        <p v-if="errorMsg" class="name-modal-error">{{ errorMsg }}</p>

        <div class="name-modal-actions">
          <button type="button" class="name-btn name-btn-secondary" :disabled="saving || deleting" @click="cerrar">
            {{ isBotDefault ? $t("name.later") : $t("name.cancel") }}
          </button>
          <button type="submit" class="name-btn name-btn-primary" :disabled="saving || deleting">
            {{ saving ? $t("name.saving") : $t("name.save") }}
          </button>
        </div>

        <div class="account-footer">
          <nuxt-link
            to="/privacidad"
            class="account-link"
            @click.native="cerrar"
          >
            {{ $t("account.privacy") }}
          </nuxt-link>
          <div class="account-buttons">
            <button
              type="button"
              class="account-btn"
              :disabled="saving || deleting"
              @click="cerrarSesion"
            >
              {{ $t("account.logout") }}
            </button>
            <button
              type="button"
              class="account-btn account-btn-danger"
              :disabled="saving || deleting"
              @click="eliminarCuenta"
            >
              {{ deleting ? $t("account.deleting") : $t("account.delete") }}
            </button>
          </div>
        </div>
      </form>
    </div>
  </v-dialog>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import { API_URL } from "@/assets/js/utils";
import perfilStore from "@/store/perfil";
import usersStore from "@/store/users";
import swal from "sweetalert";

export default Vue.extend({
  name: "NombreJugadorDialog",
  data() {
    return {
      draftName: "",
      errorMsg: "",
      saving: false,
      deleting: false,
    };
  },
  computed: {
    dialogOpen: {
      get(): boolean {
        return !!perfilStore.usernameDialog.model;
      },
      set(val: boolean): void {
        if (!val) {
          perfilStore.dismissUsernameDialog();
        } else {
          perfilStore.usernameDialog.model = true;
        }
      },
    },
    currentName(): string {
      return perfilStore.displayName || "";
    },
    isBotDefault(): boolean {
      return !this.currentName || /^bot_\d+$/i.test(this.currentName.trim());
    },
    suggestedGoogleName(): string {
      const me = usersStore.me;
      const raw = me && typeof me.name === "string" ? me.name.trim() : "";
      if (!raw || /^bot_/i.test(raw)) return "";
      return raw.slice(0, 24);
    },
  },
  watch: {
    dialogOpen: {
      immediate: true,
      handler(open: boolean) {
        if (!open) return;
        this.errorMsg = "";
        this.draftName = this.isBotDefault ? this.suggestedGoogleName : this.currentName;
      },
    },
  },
  methods: {
    cerrar(): void {
      perfilStore.dismissUsernameDialog();
    },
    async guardar(): Promise<void> {
      if (this.saving) return;
      this.errorMsg = "";
      this.saving = true;
      try {
        const res = await perfilStore.saveUsername(this.draftName);
        if (!res.ok) {
          this.errorMsg = res.error || "No se pudo guardar el nombre.";
        }
      } finally {
        this.saving = false;
      }
    },
    async cerrarSesion(): Promise<void> {
      perfilStore.dismissUsernameDialog();
      await usersStore.logout(false);
      if (this.$router && this.$route && this.$route.path !== "/") {
        this.$router.replace("/").catch(() => {});
      }
    },
    async eliminarCuenta(): Promise<void> {
      if (this.deleting) return;
      const confirmed = await swal({
        title: String(this.$t("account.deleteConfirmTitle")),
        text: String(this.$t("account.deleteConfirmText")),
        icon: "warning",
        buttons: [String(this.$t("name.cancel")), String(this.$t("account.delete"))],
        dangerMode: true,
      });
      if (!confirmed) return;

      this.deleting = true;
      this.errorMsg = "";
      try {
        const resp = await axios.delete(API_URL + "/usuarios/me", {
          validateStatus: (status) => status < 500,
        });
        if (!resp || resp.status >= 400) {
          this.errorMsg = String(this.$t("account.deleteError"));
          return;
        }
        perfilStore.dismissUsernameDialog();
        await usersStore.logout(false);
        await swal(String(this.$t("account.deleteSuccess")), { icon: "success" });
        if (this.$router && this.$route && this.$route.path !== "/") {
          this.$router.replace("/").catch(() => {});
        }
      } catch (_) {
        this.errorMsg = String(this.$t("account.deleteError"));
      } finally {
        this.deleting = false;
      }
    },
  },
});
</script>

<style scoped>
.name-modal {
  margin-bottom: 0 !important;
}

.name-modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.name-modal-close {
  background: transparent;
  border: none;
  color: #1c1309;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  padding: 2px;
}

.name-modal-body {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.name-modal-desc {
  margin: 0;
  color: var(--hk-text-muted);
  font-size: 13px;
  line-height: 1.45;
}

.name-modal-label {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--hk-gold-bright);
}

.name-modal-input {
  width: 100%;
  padding: 9px 12px;
  border-radius: 8px;
  border: 1px solid var(--hk-border-strong);
  background: rgba(12, 9, 6, 0.7);
  color: var(--hk-text);
  font-size: 14px;
  outline: none;
}

.name-modal-input:focus {
  border-color: var(--hk-gold-bright);
  box-shadow: 0 0 0 2px rgba(255, 213, 107, 0.16);
}

.name-modal-error {
  margin: 0;
  color: #ff8a80;
  font-size: 12px;
  font-weight: 600;
}

.name-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 6px;
}

.name-btn {
  padding: 7px 14px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  border: 1px solid transparent;
}

.name-btn:disabled {
  opacity: 0.6;
  cursor: default;
}

.name-btn-secondary {
  background: rgba(255, 255, 255, 0.06);
  border-color: var(--hk-border);
  color: var(--hk-text-muted);
}

.name-btn-primary {
  background: linear-gradient(180deg, #e1ae43 0%, #b48326 100%);
  color: #1c1309;
}

.account-footer {
  margin-top: 8px;
  padding-top: 12px;
  border-top: 1px solid rgba(212, 166, 74, 0.22);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.account-link {
  color: var(--hk-text-muted);
  font-size: 12px;
  text-decoration: underline;
  align-self: flex-start;
}

.account-buttons {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.account-btn {
  padding: 5px 10px;
  border-radius: 6px;
  border: 1px solid var(--hk-border);
  background: rgba(255, 255, 255, 0.05);
  color: var(--hk-text-muted);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}

.account-btn-danger {
  border-color: rgba(231, 76, 60, 0.55);
  color: #ff8a80;
  background: rgba(231, 76, 60, 0.12);
}
</style>
