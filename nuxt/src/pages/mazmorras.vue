<template>
  <div class="mazmorras-page">
    <div id="pestanas">
      <div
        class="tituloPestana"
        :class="{ activeTab: !soloMisPujas }"
        @click="cambiarVista(false)"
      >
        {{ $t("dungeons.all") }}
      </div>
      <div
        class="tituloPestana"
        :class="{ activeTab: soloMisPujas }"
        @click="cambiarVista(true)"
      >
        {{ $t("dungeons.myBids") }}
      </div>
    </div>

    <div class="contenedor">
      <div class="titulo">{{ $t("dungeons.title") }}</div>

      <v-data-table
        :headers="headers"
        :items="criaturasFiltradas"
        :loading="loading"
        :items-per-page="10"
        mobile-breakpoint="0"
        single-expand
        :expanded.sync="expanded"
      >
        <template v-slot:item="{ item, isExpanded, expand }">
          <tr>
            <td>{{ getNombre(item) }}</td>
            <td style="white-space: nowrap">
              <CriaturaIconos :criatura="item" />
            </td>
            <td style="text-align: right">{{ getMedia(item.media) }}</td>
            <td style="text-align: right">{{ Math.round(item.fuerza || 0) }}</td>
            <td style="text-align: right">{{ Math.round(item.magia || 0) }}</td>
            <td style="text-align: right">{{ Math.round(item.agilidad || 0) }}</td>
            <td style="text-align: right">{{ Math.round(item.reflejos || 0) }}</td>
            <td style="text-align: right">{{ Math.round(item.constitucion || 0) }}</td>
            <td style="text-align: right">{{ Math.round(item.defensa || 0) }}</td>
            <td style="text-align: right">{{ Math.round(item.reaccion || 0) }}</td>
            <td style="text-align: right">{{ getEdad(item.edad) }}</td>
            <td style="text-align: right">{{ item.precio }}</td>
            <td style="text-align: center; width: 44px">
              <v-btn
                icon
                small
                class="expand-btn"
                :title="isExpanded ? $t('common.hideDetails') : $t('common.viewDetails')"
                @click="toggleExpand(item, isExpanded, expand)"
              >
                <v-icon small>{{ isExpanded ? "mdi-chevron-up" : "mdi-chevron-down" }}</v-icon>
              </v-btn>
            </td>
          </tr>
        </template>

        <template v-slot:expanded-item="{ item }">
          <tr>
            <td colspan="99" style="padding: 0">
              <div class="cuerpo tabla innerTabla20 detalle-mazmorra">
                <table style="width: 100%; font-weight: bold">
                  <tbody>
                    <tr>
                      <td width="33%">
                        <table class="tablaIn">
                          <tbody>
                            <tr>
                              <td>{{ $t("cat.race") }}:</td>
                              <td style="text-align: right">{{ item.raza }}</td>
                            </tr>
                            <tr>
                              <td>{{ $t("cat.element") }}:</td>
                              <td style="text-align: right">{{ item.elemento || "-" }}</td>
                            </tr>
                            <tr>
                              <td>{{ $t("cat.mutation") }}:</td>
                              <td style="text-align: right">{{ item.mutacion || "-" }}</td>
                            </tr>
                            <tr>
                              <td>{{ $t("common.age") }}:</td>
                              <td style="text-align: right">{{ getEdad(item.edad) }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                      <td width="33%">
                        <table class="tablaIn">
                          <tbody>
                            <tr>
                              <td>{{ $t("common.battles") }}:</td>
                              <td style="text-align: right">{{ item.batallas || 0 }}</td>
                            </tr>
                            <tr>
                              <td>{{ $t("common.kills") }}:</td>
                              <td style="text-align: right">{{ item.bajas || 0 }}</td>
                            </tr>
                            <tr>
                              <td>{{ $t("common.deaths") }}:</td>
                              <td style="text-align: right">{{ item.muertes || 0 }}</td>
                            </tr>
                            <tr>
                              <td>{{ $t("common.value") }}:</td>
                              <td style="text-align: right">{{ item.valor || item.precio }}</td>
                            </tr>
                          </tbody>
                        </table>
                      </td>
                      <td width="34%">
                        <div class="puja-box">
                          <div>{{ $t("dungeons.currentBid") }} <strong>{{ item.precio }}</strong></div>
                          <div style="font-size: 12px; opacity: 0.85">
                            {{ $t("dungeons.minBid") }} {{ getPujaMinima(item) }}
                            <span v-if="item.pujaMax">{{ $t("dungeons.bidTax") }}</span>
                          </div>
                          <div class="puja-actions">
                            <input
                              v-model.number="pujasInput[item.traspasoId]"
                              type="number"
                              :min="getPujaMinima(item)"
                              class="puja-input"
                            />
                            <button
                              class="minBoton"
                              :disabled="pujandoId === item.traspasoId"
                              @click="pujar(item)"
                            >
                              {{ pujandoId === item.traspasoId ? "..." : $t("dungeons.bid") }}
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </td>
          </tr>
        </template>
      </v-data-table>
    </div>

    <div class="contenedor" style="margin-top: 12px">
      <div class="titulo">{{ $t("dungeons.search") }}</div>
      <div class="cuerpo busqueda-body">
        <div
          v-for="(filtro, idx) in filtrosDraft"
          :key="idx"
          class="filtro-row"
        >
          <select v-model="filtro.atributo" class="filtro-select">
            <option value="media">{{ $t("common.avg") }} (Ø)</option>
            <option value="fuerza">{{ $t("attr.fuerza") }}</option>
            <option value="magia">{{ $t("attr.magia") }}</option>
            <option value="agilidad">{{ $t("attr.agilidad") }}</option>
            <option value="reflejos">{{ $t("attr.reflejos") }}</option>
            <option value="constitucion">{{ $t("attr.constitucion") }}</option>
            <option value="defensa">{{ $t("attr.defensa") }}</option>
            <option value="reaccion">{{ $t("attr.reaccion") }}</option>
            <option value="precio">{{ $t("common.price") }}</option>
          </select>

          <select v-model="filtro.signo" class="filtro-select" style="width: 60px">
            <option value="mayor">&gt;</option>
            <option value="igual">=</option>
            <option value="menor">&lt;</option>
          </select>

          <input
            v-model.number="filtro.valor"
            type="number"
            class="filtro-input"
          />

          <v-btn icon small @click="eliminarFiltro(idx)">
            <v-icon small>mdi-delete</v-icon>
          </v-btn>
        </div>

        <div class="busqueda-actions">
          <button class="minBoton" @click="nuevoFiltro">{{ $t("dungeons.newFilter") }}</button>
          <div style="display: flex; gap: 8px">
            <button
              v-if="filtrosActivos.length || filtrosDraft.length"
              class="minBoton"
              @click="limpiarFiltros"
            >
              {{ $t("dungeons.clear") }}
            </button>
            <button class="minBoton" @click="aplicarFiltros">{{ $t("dungeons.find") }}</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import swal from "@/libraries/sweetalert";

import CriaturaIconos from "@/components/CriaturaIconos.vue";

import { API_URL } from "@/assets/js/utils";
import { getEdad, getMedia, setNivel, getNombre } from "@/assets/js/common";
import perfilStore from "@/store/perfil";

import { Criatura } from "../../../api/src/models/criatura";

interface Filtro {
  atributo: string;
  signo: "igual" | "mayor" | "menor";
  valor: number;
}

type MazmorraItem = Criatura & {
  traspasoId: string;
  precio: number;
  valor?: number;
  pujaMax?: number;
  comprador?: string;
  vendedor?: string;
};

export default Vue.extend({
  name: "Mazmorras",
  components: {
    CriaturaIconos,
  },
  data() {
    return {
      expanded: [] as MazmorraItem[],
      loading: false,
      soloMisPujas: false,
      pujandoId: "",
      pujasInput: {} as Record<string, number>,
      filtrosDraft: [] as Filtro[],
      filtrosActivos: [] as Filtro[],
      criaturasLista: [] as MazmorraItem[],
    };
  },
  computed: {
    headers(): any[] {
      return [
        { value: "nombre", text: this.$t("common.name") },
        { value: "raza", text: "", sortable: false },
        { value: "media", text: "Ø", align: "end" },
        { value: "fuerza", text: this.$t("attr.fuerza").slice(0, 2), align: "end" },
        { value: "magia", text: this.$t("attr.magia").slice(0, 2), align: "end" },
        { value: "agilidad", text: this.$t("attr.agilidad").slice(0, 2), align: "end" },
        { value: "reflejos", text: this.$t("attr.reflejos").slice(0, 2), align: "end" },
        { value: "constitucion", text: this.$t("attr.constitucion").slice(0, 2), align: "end" },
        { value: "defensa", text: this.$t("attr.defensa").slice(0, 2), align: "end" },
        { value: "reaccion", text: this.$t("attr.reaccion").slice(0, 2), align: "end" },
        { value: "edad", text: this.$t("common.age"), align: "end" },
        { value: "precio", text: this.$t("common.price"), align: "end" },
        { value: "actions", text: "", sortable: false },
      ];
    },
    criaturasFiltradas(): MazmorraItem[] {
      const lista = this.criaturasLista || [];
      if (!this.filtrosActivos.length) return lista;

      return lista.filter((item) => {
        return this.filtrosActivos.every((f) => {
          let val = Number((item as any)[f.atributo] || 0);
          if (f.atributo === "media") {
            val = Number(getMedia(val));
          } else if (f.atributo !== "precio") {
            val = Math.round(val);
          }
          const target = Number(f.valor || 0);
          if (f.signo === "igual") return val === target;
          if (f.signo === "mayor") return val > target;
          return val < target;
        });
      });
    },
  },
  mounted() {
    this.cargarMazmorras();
  },
  activated() {
    this.cargarMazmorras();
  },
  methods: {
    getEdad,
    getMedia,
    setNivel,
    getNombre,
    async cargarMazmorras(): Promise<void> {
      this.loading = true;
      try {
        const query = this.soloMisPujas ? "?misPujas=1" : "";
        const response = await axios.get(API_URL + "/traspasos" + query);
        this.criaturasLista = (response && response.data) || [];
      } finally {
        this.loading = false;
      }
    },
    cambiarVista(misPujas: boolean): void {
      if (this.soloMisPujas === misPujas) return;
      this.soloMisPujas = misPujas;
      this.expanded = [];
      this.cargarMazmorras();
    },
    getPujaMinima(item: MazmorraItem): number {
      const base = Number(item.pujaMax || item.precio || 50);
      return item.pujaMax ? Math.ceil(base * 1.02) : base;
    },
    toggleExpand(item: MazmorraItem, isExpanded: boolean, expand: (v: boolean) => void): void {
      if (!isExpanded && !this.pujasInput[item.traspasoId]) {
        Vue.set(this.pujasInput, item.traspasoId, this.getPujaMinima(item));
      }
      expand(!isExpanded);
    },
    async pujar(item: MazmorraItem): Promise<void> {
      const oferta = Number(this.pujasInput[item.traspasoId] || this.getPujaMinima(item));
      const min = this.getPujaMinima(item);
      if (oferta < min) {
        swal(this.$t("dungeons.minBidError", { min }));
        return;
      }

      this.pujandoId = item.traspasoId;
      try {
        const response = await axios.post(
          API_URL + "/traspasos/pujar/" + item.traspasoId,
          { oferta }
        );
        if (response && response.data) {
          item.precio = response.data.precio;
          item.pujaMax = response.data.pujaMax;
          item.comprador = response.data.comprador;
          Vue.set(this.pujasInput, item.traspasoId, this.getPujaMinima(item));
          if (perfilStore.perfil && typeof response.data.oroRestante === "number") {
            Vue.set(perfilStore.perfil, "oro", response.data.oroRestante);
          } else {
            perfilStore.refreshPerfil();
          }
          swal(
            this.$t("dungeons.bidSuccessTitle"),
            this.$t("dungeons.bidSuccessText", { bid: oferta }),
            "success"
          );
        }
      } finally {
        this.pujandoId = "";
      }
    },
    nuevoFiltro(): void {
      this.filtrosDraft.push({
        atributo: "fuerza",
        signo: "mayor",
        valor: 0,
      });
    },
    eliminarFiltro(idx: number): void {
      this.filtrosDraft.splice(idx, 1);
      this.aplicarFiltros();
    },
    aplicarFiltros(): void {
      this.filtrosActivos = this.filtrosDraft.map((f) => ({ ...f }));
    },
    limpiarFiltros(): void {
      this.filtrosDraft = [];
      this.filtrosActivos = [];
    },
  },
});
</script>

<style scoped>
.mazmorras-page {
  padding-bottom: 64px;
}
#pestanas {
  display: flex;
  gap: 6px;
  padding: 6px 8px 0;
}
.tituloPestana {
  cursor: pointer;
  padding: 7px 16px;
  border-radius: 8px 8px 0 0;
  border: 1px solid var(--hk-border);
  border-bottom: none;
  background: rgba(20, 14, 9, 0.65);
  color: var(--hk-text-muted);
  font-weight: 700;
  font-size: 13px;
  transition: background-color 140ms ease, color 140ms ease;
}
.tituloPestana.activeTab {
  background: linear-gradient(180deg, #e1ae43 0%, #b48326 100%);
  color: #1c1309;
  border-color: var(--hk-gold-bright);
}
.detalle-mazmorra {
  padding: 8px 12px;
}
.puja-box {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.puja-actions {
  display: flex;
  gap: 8px;
  align-items: center;
}
.puja-input {
  width: 90px;
  padding: 3px 6px;
  border: 1px solid rgba(255, 255, 255, 0.35);
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.3);
  color: inherit;
}
.busqueda-body {
  padding: 10px;
}
.filtro-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}
.filtro-select,
.filtro-input {
  padding: 4px 6px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  background: rgba(0, 0, 0, 0.25);
  color: inherit;
}
.filtro-input {
  width: 75px;
}
.busqueda-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 8px;
}
</style>
