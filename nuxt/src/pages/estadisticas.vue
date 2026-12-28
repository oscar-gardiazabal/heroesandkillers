<template>
  <div class="contenedor">
    <div class="titulo">{{ $t("stats.rankingTitle") }}</div>

    <v-data-table
      disable-pagination
      hide-default-footer
      mobile-breakpoint="0"
      :loading="loading"
      :loading-text="$t('stats.loading')"
      :headers="headers"
      :items="ranking"
    >
      <template v-slot:item="{ item }">
        <tr :class="{ 'row-me': item.id === usuarioId }">
          <td style="text-align: center; font-weight: 700; color: var(--hk-gold-bright)">
            {{ item.posicion || "-" }}
          </td>
          <td style="text-align: center">{{ item.division || "-" }}</td>
          <td>
            <span>{{ item.username || item.id }}</span>
            <span v-if="item.id === usuarioId" class="you-badge">{{ $t("league.you") }}</span>
          </td>
          <td style="text-align: right">{{ puntosValue(item.puntos) }}</td>
          <td style="text-align: right">{{ wlValue(item.puntos) }}</td>
          <td style="text-align: right">
            {{ item.id === usuarioId ? ownGold : "-" }}
          </td>
          <td style="text-align: center">
            <v-btn icon small :to="'/contacto/' + item.id" :title="$t('league.viewClub')">
              <v-icon small>mdi-eye</v-icon>
            </v-btn>
          </td>
        </tr>
      </template>
    </v-data-table>
  </div>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import { API_URL } from "@/assets/js/utils";
import perfilStore from "@/store/perfil";

export default Vue.extend({
  name: "Estadisticas",
  data() {
    return {
      loading: true,
      ranking: [] as any[],
    };
  },
  computed: {
    usuarioId(): string | undefined {
      return perfilStore.perfil && perfilStore.perfil.id;
    },
    ownGold(): number {
      return (perfilStore.perfil && perfilStore.perfil.oro) || 0;
    },
    headers(): any[] {
      return [
        { text: this.$t("league.pos"), value: "posicion", align: "center" },
        { text: this.$t("stats.division"), value: "division", align: "center" },
        { text: this.$t("league.club"), value: "username" },
        { text: this.$t("league.pts"), value: "puntos", align: "right" },
        { text: this.$t("league.wl"), value: "wl", align: "right", sortable: false },
        { text: this.$t("stats.gold"), value: "oro", align: "right" },
        { text: "", value: "id", sortable: false },
      ];
    },
  },
  async mounted() {
    await this.loadRanking();
  },
  async activated() {
    await this.loadRanking();
  },
  methods: {
    async loadRanking() {
      this.loading = true;
      try {
        const response = await axios.get(API_URL + "/usuarios/ranking");
        this.ranking = (response && response.data) || [];
      } finally {
        this.loading = false;
      }
    },
    puntosValue(puntos?: string): string {
      return String(puntos || "0,0-0").split(",")[0] || "0";
    },
    wlValue(puntos?: string): string {
      return String(puntos || "0,0-0").split(",").pop() || "0-0";
    },
  },
});
</script>

<style scoped>
.row-me {
  background: rgba(212, 166, 74, 0.14);
}

.you-badge {
  margin-left: 8px;
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  padding: 2px 6px;
  border-radius: 999px;
  background: rgba(255, 213, 107, 0.2);
  border: 1px solid rgba(255, 213, 107, 0.55);
  color: var(--hk-gold-bright);
}
</style>
