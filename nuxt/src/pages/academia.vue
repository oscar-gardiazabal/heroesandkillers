<template>
  <div>
    <v-tabs v-model="tab" align-with-title>
      <v-tab key="equipo"> {{ $t("nav.squad") }} </v-tab>
      <v-tab key="alineacion"> {{ $t("nav.lineup") }} </v-tab>
      <v-tab key="batallas"> {{ $t("nav.battles") }} </v-tab>
    </v-tabs>

    <v-tabs-items v-model="tab" class="contenedor academia-panel">
      <v-tab-item>
        <v-data-table
          disable-pagination
          hide-default-footer
          mobile-breakpoint="0"
          :loading="loadingCriaturas"
          :loading-text="$t('academy.loading')"
          :headers="headers"
          :items="criaturas"
        >
          <template v-slot:item="{ item }">
            <tr>
              <td>{{ getNombre(item) }}</td>
              <td style="white-space: nowrap">
                <CriaturaIconos :criatura="item" />
              </td>
              <td style="text-align: right">
                {{ getMedia(item.media) }}
              </td>
              <td style="text-align: right">{{ setNivel(item.xp) }}</td>
              <td style="text-align: right">{{ getEdad(item.edad) }}</td>
            </tr>
          </template>
        </v-data-table>
      </v-tab-item>

      <v-tab-item>
        <div class="acad-lineup-wrap">
          <div class="acad-roster">
            <div class="titulo">{{ $t("nav.squad") }}</div>
            <div class="acad-roster-list">
              <button
                v-for="item in criaturas"
                :key="item.id"
                type="button"
                class="acad-roster-item"
                :class="{ 'is-deployed': enAlineacion(item.id) }"
                @click="asignarCriatura(item)"
              >
                <span class="acad-roster-name">{{ getNombre(item) }}</span>
                <CriaturaIconos :criatura="item" />
              </button>
            </div>
          </div>

          <div class="acad-board">
            <div class="titulo acad-board-head">
              <span>{{ $t("academy.lineupTitle") }}</span>
              <span>{{ deployedCount }} / 5</span>
            </div>

            <div v-if="selectedSlotConfig" class="acad-controls">
              <v-select
                v-model="selectedSlotConfig.actitud"
                dense
                hide-details
                :items="actitudesDisponibles"
                item-text="text"
                item-value="value"
              />
              <v-select
                v-model="selectedSlotConfig.clase"
                dense
                hide-details
                :items="clasesDisponibles"
                item-text="text"
                item-value="value"
              />
            </div>

            <div class="acad-grid">
              <div
                v-for="cell in gridCells"
                :key="cell.key"
                class="acad-cell"
                :class="{
                  'is-selected': gridX === cell.x && gridY === cell.y,
                  'is-occupied': !!cell.unitId,
                }"
                @click="selectCell(cell.x, cell.y)"
              >
                <template v-if="cell.unit">
                  <div class="acad-unit-sprite" :style="unitSpriteStyle(cell.unit, cell.cfg)" />
                  <span class="acad-unit-label">{{ getNombre(cell.unit) }}</span>
                  <button
                    type="button"
                    class="acad-unit-remove"
                    :aria-label="$t('lineup.removeConfirm')"
                    @click.stop="quitarCriatura(cell.unitId)"
                  >
                    ×
                  </button>
                </template>
              </div>
            </div>

            <div class="acad-actions">
              <button type="button" class="boton" @click="saveAlin">
                {{ $t("common.save") }}
              </button>
            </div>
          </div>
        </div>
      </v-tab-item>

      <v-tab-item>
        <v-data-table
          disable-pagination
          hide-default-footer
          mobile-breakpoint="0"
          :loading="loadingBatallas"
          :loading-text="$t('academy.loadingBattles')"
          :headers="batallasHeaders"
          :items="batallas"
        >
          <template v-slot:item="{ item }">
            <tr>
              <td>{{ nombre(item.eqLocId) }}</td>
              <td>{{ nombre(item.eqVisId) }}</td>
              <td style="white-space: nowrap; text-align: center">
                {{ item.resultado || "-" }}
              </td>
              <td>{{ getFechaBySeconds(item.fecha) }}</td>
              <td style="text-align: center">
                <v-btn
                  v-if="canWatchBattle(item)"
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
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import swal from "@/libraries/sweetalert";

import CriaturaIconos from "@/components/CriaturaIconos.vue";

import { API_URL } from "@/assets/js/utils";
import {
  getEdad,
  getMedia,
  setNivel,
  getNombre,
  getFechaBySeconds,
} from "@/assets/js/common";

import perfilStore from "@/store/perfil";

import { Usuario } from "../../../api/src/models/usuario";
import { Criatura } from "../../../api/src/models/criatura";
import { Batalla } from "../../../api/src/models/batalla";

export default Vue.extend({
  name: "Academia",
  components: {
    CriaturaIconos,
  },
  data() {
    const data = {
      tab: 0,
      gridX: null as number | null,
      gridY: null as number | null,
      alineacionAcad: {} as Record<string, { x: number; y: number; clase: string; actitud: string }>,
      loadingCriaturas: true,
      loadingBatallas: true,
    };
    return data as typeof data & {
      criaturas?: Criatura[];
      batallas?: Batalla[];
      liga?: Usuario[];
    };
  },
  computed: {
    perfil: () => perfilStore.perfil,
    usuarioId: () => perfilStore.usuarioId,
    headers(): any[] {
      return [
        { value: "nombre", text: this.$t("common.name") },
        { value: "raza", text: "", sortable: false },
        { value: "media", text: "Ø", align: "end" },
        { value: "xp", text: this.$t("common.level"), align: "end" },
        { value: "edad", text: this.$t("common.age"), align: "end" },
      ];
    },
    batallasHeaders(): any[] {
      return [
        { value: "eqLocId", text: this.$t("league.home") },
        { value: "eqVisId", text: this.$t("league.away") },
        { value: "resultado", text: this.$t("league.result"), align: "center" },
        { value: "fecha", text: "" },
        { value: "actions", text: "", sortable: false, align: "center" },
      ];
    },
    division(): number | undefined {
      const perfil = this.perfil;
      if (!perfil) return;
      return perfil.division;
    },
    deployedCount(): number {
      return Object.keys(this.alineacionAcad || {}).length;
    },
    selectedUnitId(): string | undefined {
      if (this.gridX === null || this.gridY === null) return undefined;
      for (const id of Object.keys(this.alineacionAcad)) {
        const cfg = this.alineacionAcad[id];
        if (cfg && cfg.x === this.gridX && cfg.y === this.gridY) return id;
      }
      return undefined;
    },
    selectedSlotConfig(): any {
      const id = this.selectedUnitId;
      return id ? this.alineacionAcad[id] : null;
    },
    actitudesDisponibles(): Array<{ value: string; text: string }> {
      return [
        { value: "agresivo", text: this.$t("lineup.attAggressive") },
        { value: "moderado", text: this.$t("lineup.attModerate") },
        { value: "cauto", text: this.$t("lineup.attCautious") },
      ];
    },
    clasesDisponibles(): Array<{ value: string; text: string }> {
      const base = [
        { value: "barbaro", text: this.$t("class.barbaro") },
        { value: "arquero", text: this.$t("class.arquero") },
        { value: "mago", text: this.$t("class.mago") },
      ];
      const list = this.criaturas || [];
      const unit = list.find((c) => c.id === this.selectedUnitId);
      const raza = unit && unit.raza === "duende" ? "goblin" : unit && unit.raza;
      if (raza === "humano") {
        base.push({ value: "shinobi", text: `${this.$t("class.shinobi")} ${this.$t("lineup.specialSuffix")}` });
      } else if (raza === "goblin") {
        base.push({ value: "healer", text: `${this.$t("class.healer")} ${this.$t("lineup.specialSuffix")}` });
      } else if (raza === "muerto") {
        base.push({ value: "paladin", text: `${this.$t("class.paladin")} ${this.$t("lineup.specialSuffix")}` });
      }
      return base;
    },
    gridCells(): any[] {
      const cells: any[] = [];
      const list = this.criaturas || [];
      for (let y = 0; y < 5; y++) {
        for (let x = 0; x < 3; x++) {
          let unitId = "";
          let cfg: any = null;
          for (const cid of Object.keys(this.alineacionAcad)) {
            const c = this.alineacionAcad[cid];
            if (c && c.x === x && c.y === y) {
              unitId = cid;
              cfg = c;
              break;
            }
          }
          const unit = unitId ? list.find((u) => u.id === unitId) : null;
          cells.push({
            key: `${x}_${y}`,
            x,
            y,
            unitId,
            cfg,
            unit,
          });
        }
      }
      return cells;
    },
  },
  watch: {
    "perfil.alinAcad": {
      immediate: true,
      handler(raw) {
        if (!raw || typeof raw !== "string") {
          this.alineacionAcad = {};
          return;
        }
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            const map: Record<string, any> = {};
            for (const item of parsed) {
              if (!item || !item.id) continue;
              const pos = Number(item.posicion) || 0;
              map[item.id] = {
                x: Math.floor(pos / 5),
                y: pos % 5,
                clase: item.clase || "barbaro",
                actitud: item.actitud || "moderado",
              };
            }
            this.alineacionAcad = map;
          } else if (parsed && typeof parsed === "object") {
            this.alineacionAcad = parsed;
          }
        } catch (_) {
          this.alineacionAcad = {};
        }
      },
    },
  },
  activated() {
    const ac = (this as any).$asyncComputed;
    if (ac) {
      ac.criaturas && ac.criaturas.update && ac.criaturas.update();
      ac.batallas && ac.batallas.update && ac.batallas.update();
    }
  },
  asyncComputed: {
    criaturas: {
      async get() {
        const uid = this.usuarioId;
        if (!uid) return [];
        this.loadingCriaturas = true;
        try {
          const req = API_URL + "/criaturas/academia/usuario";
          const response = await axios.get(req);
          return (response && response.data) || [];
        } finally {
          this.loadingCriaturas = false;
        }
      },
      default: [],
    },
    batallas: {
      async get() {
        const uid = this.usuarioId;
        if (!uid) return [];
        this.loadingBatallas = true;
        try {
          const response = await axios.get(API_URL + "/batallas/academia");
          return (response && response.data) || [];
        } finally {
          this.loadingBatallas = false;
        }
      },
      default: [],
    },
    async liga(): Promise<Usuario[] | undefined> {
      const division = this.division;
      if (!division) return;
      const response = await axios.get(API_URL + "/usuarios/liga/" + division);
      const liga = response && response.data;
      if (!liga) return;
      return liga.sort((a, b) => a.posicion - b.posicion);
    },
  },
  methods: {
    getEdad,
    getMedia,
    setNivel,
    getNombre,
    getFechaBySeconds,
    canWatchBattle(item: any): boolean {
      if (!item) return false;
      if (item.resultado) return true;
      return Number(item.fecha || 0) > 0 && Number(item.fecha) <= Math.floor(Date.now() / 1000);
    },
    enAlineacion(id: string): boolean {
      return Boolean(this.alineacionAcad && this.alineacionAcad[id]);
    },
    selectCell(x: number, y: number): void {
      if (this.gridX === x && this.gridY === y) {
        this.gridX = null;
        this.gridY = null;
      } else {
        this.gridX = x;
        this.gridY = y;
      }
    },
    asignarCriatura(criatura: Criatura): void {
      if (!criatura || !criatura.id) return;
      if (this.gridX === null || this.gridY === null) {
        swal(this.$t("lineup.selectCell"), "", "info");
        return;
      }
      const existingSelf = this.alineacionAcad[criatura.id];
      const occupantId = Object.keys(this.alineacionAcad).find(
        (id) =>
          id !== criatura.id &&
          this.alineacionAcad[id] &&
          this.alineacionAcad[id].x === this.gridX &&
          this.alineacionAcad[id].y === this.gridY
      );

      if (!existingSelf && !occupantId && Object.keys(this.alineacionAcad).length >= 5) {
        swal(this.$t("lineup.max5"), "", "warning");
        return;
      }

      if (occupantId) {
        if (existingSelf) {
          Vue.set(this.alineacionAcad, occupantId, {
            ...this.alineacionAcad[occupantId],
            x: existingSelf.x,
            y: existingSelf.y,
          });
        } else {
          Vue.delete(this.alineacionAcad, occupantId);
        }
      }

      Vue.set(this.alineacionAcad, criatura.id, {
        x: this.gridX,
        y: this.gridY,
        clase: (existingSelf && existingSelf.clase) || "barbaro",
        actitud: (existingSelf && existingSelf.actitud) || "moderado",
      });
    },
    quitarCriatura(id: string): void {
      if (!id) return;
      Vue.delete(this.alineacionAcad, id);
    },
    unitSpriteStyle(unit: Criatura, cfg: any): Record<string, string> {
      const raza = unit.raza === "duende" ? "goblin" : unit.raza;
      const row = raza === "goblin" ? 1 : raza === "muerto" ? 2 : 0;
      const clase = (cfg && cfg.clase) || "barbaro";
      const col =
        clase === "arquero"
          ? 1
          : clase === "mago"
            ? 2
            : clase === "shinobi" || clase === "healer" || clase === "paladin"
              ? 3
              : 0;
      return {
        backgroundImage: "url('/img/alineacion/clase.png')",
        backgroundSize: "400% 300%",
        backgroundPosition: `${(col / 3) * 100}% ${(row / 2) * 100}%`,
      };
    },
    async saveAlin(): Promise<void> {
      const alinAcad = JSON.stringify(this.alineacionAcad);
      const response = await axios.post(API_URL + "/usuarios/me", {
        alinAcad,
      });
      if (!response) return;
      if (perfilStore.perfil) {
        Vue.set(perfilStore.perfil, "alinAcad", alinAcad);
      }
      swal(this.$t("lineup.saved"), "", "success");
    },
    nombre(usuarioId: string): string {
      const liga = this.liga;
      if (!liga) return "";
      const usuario = liga.find((u) => u.id == usuarioId);
      return (usuario && usuario.username) || "";
    },
  },
});
</script>

<style scoped>
.acad-lineup-wrap {
  display: grid;
  grid-template-columns: 1fr;
  gap: 14px;
  padding: 12px;
}

@media (min-width: 820px) {
  .acad-lineup-wrap {
    grid-template-columns: minmax(220px, 1fr) minmax(300px, 1.25fr);
  }
}

.acad-roster,
.acad-board {
  border: 1px solid rgba(212, 166, 74, 0.25);
  border-radius: 8px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.2);
}

.acad-roster-list {
  display: flex;
  flex-direction: column;
}

.acad-roster-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  width: 100%;
  padding: 8px 12px;
  border: none;
  border-bottom: 1px solid rgba(212, 166, 74, 0.14);
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: left;
}

.acad-roster-item.is-deployed {
  background: rgba(205, 159, 59, 0.28);
}

.acad-roster-name {
  font-weight: 600;
  font-size: 13px;
}

.acad-board-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.acad-controls {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  padding: 10px 12px 0;
}

.acad-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  padding: 12px;
}

.acad-cell {
  position: relative;
  min-height: 74px;
  border-radius: 8px;
  border: 1px dashed rgba(212, 166, 74, 0.35);
  background: rgba(255, 255, 255, 0.03);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  padding: 4px;
}

.acad-cell.is-selected {
  border-style: solid;
  border-color: #ffd56b;
  box-shadow: inset 0 0 14px rgba(255, 213, 107, 0.28);
}

.acad-unit-sprite {
  width: 44px;
  height: 44px;
  background-repeat: no-repeat;
}

.acad-unit-label {
  font-size: 11px;
  font-weight: 700;
  text-align: center;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.acad-unit-remove {
  position: absolute;
  top: 2px;
  right: 4px;
  width: 22px;
  height: 22px;
  border: none;
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.65);
  color: #ff7b72;
  font-weight: 800;
  cursor: pointer;
}

.acad-actions {
  display: flex;
  justify-content: flex-end;
  padding: 0 12px 12px;
}
</style>
