<template>
  <div v-if="loading" class="club-loading">
    <v-progress-circular indeterminate color="amber" size="32" />
    <span>{{ $t("club.loading") }}</span>
  </div>

  <div v-else class="club-wrap">
    <div class="club-top-grid">
      <div class="contenedor">
        <div class="titulo club-card-head">
          <span>{{ (perfil && perfil.username) || $t("nav.club") }}</span>
          <span v-if="perfil && perfil.division" class="club-badge">
            {{ $t("league.division") }} {{ perfil.division }}
          </span>
        </div>

        <div class="club-summary-body">
          <div class="club-metrics">
            <div class="club-metric">
              <span>{{ $t("hud.rank") }}</span>
              <strong>#{{ (perfil && perfil.posicion) || "-" }}</strong>
            </div>
            <div class="club-metric">
              <span>{{ $t("league.pts") }}</span>
              <strong>{{ clubPoints }}</strong>
            </div>
            <div class="club-metric">
              <span>{{ $t("league.wl") }}</span>
              <strong>{{ clubRecord }}</strong>
            </div>
            <div class="club-metric">
              <span>{{ $t("stats.gold") }}</span>
              <strong>{{ (perfil && perfil.oro) || 0 }}</strong>
            </div>
          </div>

          <div class="club-trophies">
            <div class="club-subhead">{{ $t("club.trophies") }}</div>
            <div v-if="!trofeos || !trofeos.length" class="club-empty">
              {{ $t("club.noTrophies") }}
            </div>
            <div v-else class="club-trophy-list">
              <div
                v-for="(trofeo, idx) in trofeos"
                :key="trofeo.id || idx"
                class="club-trophy-pill"
                :title="trofeo.descripcion || ''"
              >
                <v-icon small color="amber">mdi-trophy</v-icon>
                <span>{{ trofeo.descripcion || trofeo.tipo || $t("club.trophies") }}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="contenedor">
        <div class="titulo">{{ $t("club.messageTitle") }}</div>
        <div class="club-msg-body">
          <input
            v-model.trim="asunto"
            type="text"
            class="club-input"
            :placeholder="$t('club.subject')"
            maxlength="80"
          />
          <textarea
            v-model.trim="mensaje"
            rows="3"
            class="club-input club-textarea"
            :placeholder="$t('club.messagePlaceholder')"
            maxlength="500"
          />
          <div class="club-msg-actions">
            <button
              type="button"
              class="boton"
              :disabled="sending"
              @click="enviarMensaje"
            >
              {{ $t("league.send") }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div class="contenedor">
      <v-tabs v-model="tab" align-with-title>
        <v-tab key="squad">{{ $t("club.squad") }}</v-tab>
        <v-tab key="matches">{{ $t("club.matches") }}</v-tab>
      </v-tabs>

      <v-tabs-items v-model="tab" class="club-tabs-body">
        <v-tab-item key="squad">
          <v-data-table
            disable-pagination
            hide-default-footer
            mobile-breakpoint="0"
            :headers="squadHeaders"
            :items="equipo"
          >
            <template v-slot:item="{ item }">
              <tr>
                <td>{{ getNombre(item) }}</td>
                <td style="white-space: nowrap">
                  <CriaturaIconos :criatura="item" />
                </td>
                <td style="text-align: right">{{ getMedia(item.media) }}</td>
                <td style="text-align: right">{{ getEdad(item.edad) }}</td>
              </tr>
            </template>
          </v-data-table>
        </v-tab-item>

        <v-tab-item key="matches">
          <v-data-table
            disable-pagination
            hide-default-footer
            mobile-breakpoint="0"
            :headers="matchHeaders"
            :items="clubMatches"
          >
            <template v-slot:item="{ item }">
              <tr>
                <td>{{ item.localName }}</td>
                <td>{{ item.visitanteName }}</td>
                <td style="text-align: center; white-space: nowrap">
                  <nuxt-link
                    v-if="item.resultado"
                    :to="'/batallas/' + item.id"
                    class="club-result-link"
                  >
                    {{ item.resultado }}
                  </nuxt-link>
                  <span v-else>-</span>
                </td>
                <td style="text-align: center">
                  <v-btn
                    v-if="canWatchMatch(item)"
                    icon
                    small
                    :to="'/batallas/' + item.id"
                  >
                    <v-icon small>mdi-eye</v-icon>
                  </v-btn>
                  <v-icon v-else small style="opacity: 0.35">mdi-clock-outline</v-icon>
                </td>
              </tr>
            </template>
          </v-data-table>
        </v-tab-item>
      </v-tabs-items>
    </div>
  </div>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import swal from "@/libraries/sweetalert";

import CriaturaIconos from "@/components/CriaturaIconos.vue";

import { API_URL } from "@/assets/js/utils";
import { getEdad, getMedia, getNombre } from "@/assets/js/common";

export default Vue.extend({
  name: "ContactoClub",
  components: {
    CriaturaIconos,
  },
  data() {
    return {
      tab: 0,
      loading: true,
      sending: false,
      asunto: "",
      mensaje: "",
      perfil: null as any,
      equipo: [] as any[],
      trofeos: [] as any[],
      batallas: [] as any[],
      ligaMap: {} as Record<string, string>,
    };
  },
  computed: {
    contactoId(): string {
      return this.$route.params.id;
    },
    clubPoints(): string {
      const p = (this.perfil && this.perfil.puntos) || "0,0-0";
      return String(p).split(",")[0] || "0";
    },
    clubRecord(): string {
      const p = (this.perfil && this.perfil.puntos) || "0,0-0";
      return String(p).split(",").pop() || "0-0";
    },
    squadHeaders(): any[] {
      return [
        { text: this.$t("common.name"), value: "nombre" },
        { text: "", value: "raza", sortable: false },
        { text: "Ø", value: "media", align: "right" },
        { text: this.$t("common.age"), value: "edad", align: "right" },
      ];
    },
    matchHeaders(): any[] {
      return [
        { text: this.$t("league.home"), value: "eqLocId" },
        { text: this.$t("league.away"), value: "eqVisId" },
        { text: this.$t("league.result"), value: "resultado", align: "center" },
        { text: "", value: "id", sortable: false },
      ];
    },
    clubMatches(): any[] {
      const id = this.contactoId;
      return (this.batallas || [])
        .filter((b: any) => b.eqLocId === id || b.eqVisId === id)
        .map((b: any) => ({
          ...b,
          localName: this.ligaMap[b.eqLocId] || b.eqLocId,
          visitanteName: this.ligaMap[b.eqVisId] || b.eqVisId,
        }));
    },
  },
  watch: {
    contactoId: {
      immediate: true,
      handler() {
        this.loadClub();
      },
    },
  },
  methods: {
    getEdad,
    getMedia,
    getNombre,
    canWatchMatch(item: any): boolean {
      if (!item) return false;
      if (item.resultado) return true;
      const nowSec = Math.floor(Date.now() / 1000);
      return Number(item.fecha || 0) > 0 && Number(item.fecha) <= nowSec;
    },
    async loadClub() {
      if (!this.contactoId) return;
      this.loading = true;
      try {
        const [perfilRes, eqRes, troRes] = await Promise.all([
          axios.get(API_URL + "/usuarios/" + this.contactoId),
          axios.get(API_URL + "/criaturas/usuario/" + this.contactoId),
          axios.get(API_URL + "/trofeos/usuario/" + this.contactoId).catch(() => ({ data: [] })),
        ]);
        this.perfil = (perfilRes && perfilRes.data) || null;
        this.equipo = (eqRes && eqRes.data) || [];
        this.trofeos = (troRes && troRes.data) || [];

        const div = this.perfil && this.perfil.division;
        if (div) {
          const [ligaRes, calRes] = await Promise.all([
            axios.get(API_URL + "/usuarios/liga/" + div).catch(() => ({ data: [] })),
            axios.get(API_URL + "/calendario/" + div).catch(() => ({ data: [] })),
          ]);
          const map: Record<string, string> = {};
          for (const u of (ligaRes && ligaRes.data) || []) {
            map[u.id] = u.username || u.id;
          }
          this.ligaMap = map;
          this.batallas = (calRes && calRes.data) || [];
        }
      } finally {
        this.loading = false;
      }
    },
    async enviarMensaje() {
      if (!this.asunto || !this.mensaje) {
        swal(this.$t("club.emptyMsg"));
        return;
      }
      this.sending = true;
      try {
        await axios.post(API_URL + "/mensajes/usuario", {
          receptor: this.contactoId,
          asunto: this.asunto,
          mensaje: this.mensaje,
        });
        this.asunto = "";
        this.mensaje = "";
        swal({ icon: "success", text: this.$t("club.messageSent") });
      } finally {
        this.sending = false;
      }
    },
  },
});
</script>

<style scoped>
.club-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 56px 16px;
  color: var(--hk-text-muted);
}

.club-wrap {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.club-top-grid {
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 14px;
}

.club-top-grid > .contenedor {
  margin-bottom: 0;
}

@media (max-width: 860px) {
  .club-top-grid {
    grid-template-columns: 1fr;
  }
}

.club-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.club-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(28, 19, 9, 0.25);
  color: #1c1309;
}

.club-summary-body,
.club-msg-body {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.club-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.club-metric {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(212, 166, 74, 0.2);
}

.club-metric span {
  font-size: 11px;
  color: var(--hk-text-muted);
}

.club-metric strong {
  color: var(--hk-gold-bright);
  font-size: 15px;
}

.club-subhead {
  font-size: 12px;
  font-weight: 700;
  color: var(--hk-gold);
  margin-bottom: 6px;
}

.club-empty {
  font-size: 12px;
  color: var(--hk-text-muted);
}

.club-trophy-list {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.club-trophy-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 9px;
  border-radius: 999px;
  background: rgba(212, 166, 74, 0.12);
  border: 1px solid rgba(212, 166, 74, 0.3);
  font-size: 12px;
  color: var(--hk-text);
}

.club-input {
  width: 100%;
  background: rgba(15, 11, 7, 0.55);
  border: 1px solid var(--hk-border);
  border-radius: 8px;
  color: var(--hk-text);
  padding: 8px 10px;
  font-size: 13px;
}

.club-input:focus {
  outline: none;
  border-color: var(--hk-gold-bright);
}

.club-textarea {
  resize: vertical;
}

.club-msg-actions {
  display: flex;
  justify-content: flex-end;
}

.club-tabs-body {
  background: transparent !important;
}

.club-result-link {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(212, 166, 74, 0.18);
  border: 1px solid rgba(212, 166, 74, 0.4);
  color: var(--hk-gold-bright);
  font-weight: 700;
  font-size: 12px;
  text-decoration: none;
}
</style>
