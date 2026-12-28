<template>
  <div class="contenedor">
    <v-tabs v-model="tab" align-with-title>
      <v-tab key="inbox">{{ $t("messages.inbox") }}</v-tab>
      <v-tab key="sent">{{ $t("messages.sent") }}</v-tab>
    </v-tabs>

    <v-tabs-items v-model="tab" class="msg-tabs-body">
      <v-tab-item key="inbox">
        <div v-if="!inbox.length" class="msg-empty">{{ $t("messages.empty") }}</div>
        <div v-else class="msg-list">
          <div
            v-for="msg in inbox"
            :key="msg.id"
            class="msg-item"
            :class="{ 'msg-unread': !msg.leido }"
          >
            <div class="msg-item-head">
              <strong>{{ msg.asunto }}</strong>
              <span class="msg-meta">
                {{ $t("messages.from") }}: {{ resolveName(msg.emisor) || $t("messages.system") }}
              </span>
            </div>
            <p class="msg-item-body">{{ msg.mensaje }}</p>
            <div v-if="!msg.leido" class="msg-item-actions">
              <button type="button" class="minBoton" @click="markRead(msg)">
                {{ $t("messages.markRead") }}
              </button>
            </div>
          </div>
        </div>
      </v-tab-item>

      <v-tab-item key="sent">
        <div v-if="!sent.length" class="msg-empty">{{ $t("messages.empty") }}</div>
        <div v-else class="msg-list">
          <div v-for="msg in sent" :key="msg.id" class="msg-item">
            <div class="msg-item-head">
              <strong>{{ msg.asunto }}</strong>
              <span class="msg-meta">{{ $t("messages.to") }}: {{ resolveName(msg.receptor) }}</span>
            </div>
            <p class="msg-item-body">{{ msg.mensaje }}</p>
          </div>
        </div>
      </v-tab-item>
    </v-tabs-items>
  </div>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import { API_URL } from "@/assets/js/utils";
import perfilStore from "@/store/perfil";

export default Vue.extend({
  name: "Mensajes",
  data() {
    return {
      tab: 0,
      mensajes: [] as any[],
      clubNames: {} as Record<string, string>,
    };
  },
  computed: {
    usuarioId(): string | undefined {
      return perfilStore.perfil && perfilStore.perfil.id;
    },
    inbox(): any[] {
      const id = this.usuarioId;
      return (this.mensajes || []).filter((m) => m.receptor === id);
    },
    sent(): any[] {
      const id = this.usuarioId;
      return (this.mensajes || []).filter((m) => m.emisor === id);
    },
  },
  async mounted() {
    await this.loadMessages();
  },
  async activated() {
    await this.loadMessages();
  },
  methods: {
    resolveName(id?: string): string {
      if (!id) return "";
      return this.clubNames[id] || id;
    },
    async loadMessages() {
      const [msgRes, rankRes] = await Promise.all([
        axios.get(API_URL + "/mensajes/usuario"),
        axios.get(API_URL + "/usuarios/ranking").catch(() => ({ data: [] })),
      ]);
      this.mensajes = (msgRes && msgRes.data) || [];
      const map: Record<string, string> = {};
      for (const u of (rankRes && rankRes.data) || []) {
        if (u && u.id && u.username) {
          map[u.id] = u.username;
        }
      }
      if (perfilStore.perfil && perfilStore.perfil.id && perfilStore.perfil.username) {
        map[perfilStore.perfil.id] = perfilStore.perfil.username;
      }
      this.clubNames = map;
    },
    async markRead(msg: any) {
      const res = await axios.post(API_URL + "/mensajes/leido/" + msg.id);
      if (!res) return;
      msg.leido = 1;
      perfilStore.refreshMensajes();
    },
  },
});
</script>

<style scoped>
.msg-tabs-body {
  background: transparent !important;
  padding: 14px;
}

.msg-empty {
  padding: 20px;
  text-align: center;
  color: var(--hk-text-muted);
  font-size: 13px;
}

.msg-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.msg-item {
  padding: 12px 14px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(212, 166, 74, 0.2);
}

.msg-unread {
  border-color: rgba(255, 213, 107, 0.55);
  background: rgba(212, 166, 74, 0.08);
}

.msg-item-head {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
}

.msg-item-head strong {
  color: var(--hk-gold-bright);
  font-size: 14px;
}

.msg-meta {
  color: var(--hk-text-muted);
  font-size: 12px;
}

.msg-item-body {
  margin: 0;
  color: var(--hk-text);
  font-size: 13px;
  line-height: 1.45;
}

.msg-item-actions {
  margin-top: 8px;
  display: flex;
  justify-content: flex-end;
}
</style>
