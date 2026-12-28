<template>
  <JuegoIntro v-if="!division && me === false" @login="abrirLogin" />

  <div v-else-if="!division" class="liga-loading">
    <v-progress-circular indeterminate color="amber" size="32" />
    <span>{{ $t("league.loading") }}</span>
  </div>

  <div v-else class="liga-grid">
    <div class="liga-col-main">
      <div id="division" class="contenedor">
        <div class="titulo liga-card-head">
          <span>{{ $t("league.standings") }}</span>
          <span v-if="division" class="liga-div-badge">{{ $t("league.division") }} {{ division }}</span>
        </div>

        <div class="cuerpo">
          <table class="thead">
            <thead>
              <tr>
                <th id="ordenar" class="pos" style="width: 48px">{{ $t("league.pos") }}</th>
                <th>{{ $t("league.club") }}</th>
                <th style="text-align: right; width: 72px">{{ $t("league.pts") }}</th>
                <th style="text-align: right; width: 84px">{{ $t("league.wl") }}</th>
                <th style="width: 48px"></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="eq in liga" :key="eq.id" :class="[rowRankClass(eq.posicion), { 'row-me': eq.id === usuarioId }]">
                <td class="pos-cell">{{ eq.posicion }}</td>
                <td class="team-cell">
                  <span>{{ eq.username || "-" }}</span>
                  <span v-if="eq.id === usuarioId" class="you-badge">{{ $t("league.you") }}</span>
                </td>
                <td style="text-align: right">{{ (eq.puntos || "0,0-0").split(",")[0] }}</td>
                <td style="text-align: right">{{ (eq.puntos || "0,0-0").split(",").pop() }}</td>
                <td style="text-align: center">
                  <v-btn icon small :to="'/contacto/' + eq.id" :title="$t('league.viewClub')">
                    <v-icon small>mdi-eye</v-icon>
                  </v-btn>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div id="foro" class="contenedor">
        <div class="titulo">{{ $t("league.press") }}</div>
        <div class="cuerpo foro-body">
          <div id="comentarios" class="foro-feed">
            <div id="mensajes" class="foro-mensajes">
              <div v-if="!prensa || !prensa.length" class="foro-empty">
                {{ $t("league.noMessages") }}
              </div>
              <div v-for="mensaje in prensa" :key="mensaje.id" class="foro-item">
                <span class="foro-autor">{{ nombre(mensaje.usuario) || "Manager" }}:</span>
                <span class="foro-texto">{{ mensaje.mensaje }}</span>
              </div>
            </div>
          </div>
          <div id="textarea" class="foro-input-bar">
            <input
              v-model="mensaje"
              id="mensaje"
              type="text"
              :placeholder="$t('league.pressPlaceholder')"
              @keyup.enter="enviarMensajePrensa"
            />
            <button
              id="mensajeBoton"
              type="button"
              class="minBoton"
              @click="enviarMensajePrensa"
            >
              {{ $t("league.send") }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div id="listaBatallas" class="liga-col-side">
      <div class="contenedor">
        <div class="titulo">{{ $t("league.schedule") }}</div>
        <div class="cuerpo tabla calendario-scroll">
          <table class="tbody">
            <thead>
              <tr>
                <th>{{ $t("league.home") }}</th>
                <th>{{ $t("league.away") }}</th>
                <th style="text-align: center">{{ $t("league.result") }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="batalla in calendarioDivision" :key="batalla.id">
                <td style="text-align: center">
                  {{ nombre(batalla.eqLocId) }}
                </td>
                <td style="text-align: center">
                  {{ nombre(batalla.eqVisId) }}
                </td>
                <td style="text-align: center">
                  <nuxt-link
                    v-if="batalla.resultado"
                    :to="'/batallas/' + batalla.id"
                    class="score-pill"
                  >
                    {{ batalla.resultado }}
                  </nuxt-link>
                  <span v-else class="score-pending">-</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import swal from "@/libraries/sweetalert";

import { API_URL } from "@/assets/js/utils";

import perfilStore from "@/store/perfil";
import usersStore from "@/store/users";
import JuegoIntro from "@/components/JuegoIntro.vue";

import { Usuario } from "../../../api/src/models/usuario";
import { Batalla } from "../../../api/src/models/batalla";
import { MensajePrensa } from "../../../api/src/models/mensajePrensa";

const multDivisiones = 3;

export default Vue.extend({
  name: "Mapa",
  components: {
    JuegoIntro,
  },
  data() {
    const data = {
      division: null as number | null,
      subdivision: null as number | null,
      mensaje: "",
    };

    return data as typeof data & {
      liga?: any[];
      prensa?: MensajePrensa[];
      calendarioDivision?: any[];
    };
  },
  computed: {
    me: () => usersStore.me,
    perfil: () => perfilStore.perfil,
    usuarioId: () => perfilStore.usuarioId,
    divisiones(): number | undefined {
      return 9;
    },
    subdivisiones(): number {
      const division = this.division;
      if (!division) return 0;
      return Math.pow(multDivisiones, division - 1);
    },
  },
  asyncComputed: {
    async liga(): Promise<Usuario[] | undefined> {
      void perfilStore.ligaRefreshKey;
      const division = this.division;
      if (!division) return;
      const response = await axios.get(API_URL + "/usuarios/liga/" + division);
      const liga = response && response.data;
      if (!liga) return;
      return liga.sort((a, b) => a.posicion - b.posicion);
    },
    async prensa(): Promise<MensajePrensa[] | undefined> {
      const division = this.division;
      if (!division) return;
      const req = API_URL + "/mensajes/prensa/" + division;
      const response = await axios.get(req);
      return response && response.data;
    },
    async calendarioDivision(): Promise<Batalla[] | undefined> {
      const division = this.division;
      if (!division) return;
      const response = await axios.get(API_URL + "/calendario/" + division);
      return response && response.data;
    },
  },
  activated() {
    const ac = (this as any).$asyncComputed;
    if (ac && this.division) {
      ac.liga && ac.liga.update && ac.liga.update();
      ac.prensa && ac.prensa.update && ac.prensa.update();
      ac.calendarioDivision && ac.calendarioDivision.update && ac.calendarioDivision.update();
    }
  },
  watch: {
    perfil: {
      immediate: true,
      handler(perfil) {
        if (perfil && perfil.division) {
          this.division = perfil.division;
          this.subdivision = perfil.division;
        } else {
          this.division = null;
          this.subdivision = null;
        }
      },
    },
  },
  methods: {
    abrirLogin(): void {
      usersStore.login();
    },
    async enviarMensajePrensa(): Promise<void> {
      const division = this.division;
      const usuario = this.usuarioId;
      const mensaje = (this.mensaje || "").trim();
      const prensa = this.prensa;

      if (!mensaje) {
        swal(this.$t("league.emptyMsg"));
        return;
      }

      prensa && prensa.push({ id: "tmp_" + Date.now(), division, usuario, mensaje } as any);
      this.mensaje = "";

      await axios.post(API_URL + "/mensajes/prensa", { mensaje });
    },
    nombre(usuarioId: string): string {
      const liga = this.liga;
      if (!liga) return "";
      const usuario = liga.find((u) => u.id == usuarioId);
      return (usuario && usuario.username) || "";
    },
    rowRankClass(pos: number): string {
      if (pos === 1) return "rank-first";
      if (pos === 2) return "rank-promo";
      if (pos >= 8) return "rank-releg";
      return "";
    },
  },
});
</script>

<style scoped>
.liga-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  min-height: 240px;
  color: var(--hk-text-muted);
  font-size: 14px;
}

.liga-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  align-items: start;
}

@media (min-width: 860px) {
  .liga-grid {
    grid-template-columns: minmax(0, 1.3fr) minmax(320px, 1fr);
  }
}

.liga-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.liga-div-badge {
  font-size: 11px;
  padding: 2px 8px;
  border-radius: 999px;
  background: rgba(28, 19, 9, 0.2);
}

.pos-cell {
  font-weight: 700;
  color: var(--hk-gold-bright) !important;
}

.team-cell {
  font-weight: 600;
}

.you-badge {
  display: inline-block;
  vertical-align: middle;
  margin-left: 6px;
  font-size: 10px;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 1px 6px;
  border-radius: 999px;
  background: rgba(255, 213, 107, 0.22);
  border: 1px solid rgba(255, 213, 107, 0.55);
  color: var(--hk-gold-bright);
}

tr.row-me td {
  box-shadow: inset 0 1px 0 rgba(255, 213, 107, 0.28), inset 0 -1px 0 rgba(255, 213, 107, 0.28);
}

tr.rank-first td {
  background: rgba(46, 204, 113, 0.08);
}

tr.rank-promo td {
  background: rgba(241, 196, 15, 0.07);
}

tr.rank-releg td {
  background: rgba(231, 76, 60, 0.07);
}

.foro-body {
  padding: 12px !important;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.foro-feed {
  max-height: 200px;
  overflow-y: auto;
  scrollbar-gutter: stable;
}

.foro-mensajes {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.foro-empty {
  color: var(--hk-text-muted);
  font-size: 13px;
  padding: 4px 0;
}

.foro-item {
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(212, 166, 74, 0.14);
  font-size: 13px;
}

.foro-autor {
  color: var(--hk-gold-bright);
  font-weight: 700;
  margin-inline-end: 6px;
}

.foro-input-bar {
  display: flex;
  gap: 8px;
  align-items: center;
}

#textarea.foro-input-bar #mensaje {
  flex: 1;
  width: auto;
  padding: 8px 12px;
  border-radius: 8px;
  border: 1px solid var(--hk-border);
  background: rgba(12, 9, 6, 0.55);
  color: var(--hk-text);
  font-size: 14px;
}

#textarea.foro-input-bar #mensaje::placeholder {
  color: var(--hk-text-muted);
}

#textarea.foro-input-bar #mensajeBoton {
  position: static;
  width: auto;
  height: auto;
}

.calendario-scroll {
  max-height: 540px;
  overflow-y: auto;
  scrollbar-gutter: stable;
}

.score-pill {
  display: inline-block;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(212, 166, 74, 0.16);
  border: 1px solid rgba(212, 166, 74, 0.45);
  color: var(--hk-gold-bright);
  font-weight: 700;
  font-size: 12px;
}

.score-pending {
  color: var(--hk-text-muted);
}
</style>