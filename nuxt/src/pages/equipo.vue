<template>
  <div class="equipo-layout">
    <div class="contenedor">
      <div class="titulo equipo-card-head">
        <span>{{ $t("squad.title") }}</span>
        <nuxt-link to="/alineacion" class="minBoton">{{ $t("nav.lineup") }}</nuxt-link>
      </div>
      <v-data-table
        disable-pagination
        hide-default-footer
        mobile-breakpoint="0"
        single-expand
        :loading="loadingCriaturas"
        :loading-text="$t('squad.loading')"
        :headers="criaturasHeaders"
        :items="criaturas"
      >
        <template v-slot:item="{ item, isExpanded, expand }">
          <tr>
            <td>{{ getNombre(item) }}</td>
            <td>
              <CriaturaIconos :criatura="item" />
            </td>
            <td style="text-align: right">
              {{ getMedia(item.media) }}
            </td>
            <!-- <td style="text-align: right">{{ setNivel(item.exp) }}</td> -->
            <td style="text-align: right">{{ getEdad(item.edad) }}</td>
            <td style="text-align: center; width: 44px">
              <v-btn
                icon
                small
                class="expand-btn"
                :title="isExpanded ? $t('common.hideDetails') : $t('common.viewDetails')"
                @click="expand(!isExpanded)"
              >
                <v-icon small>{{ isExpanded ? "mdi-chevron-up" : "mdi-chevron-down" }}</v-icon>
              </v-btn>
            </td>
          </tr>
        </template>

        <template v-slot:expanded-item="{ item }">
          <tr>
            <td colspan="99" style="padding: 0">
              <div
                class="cuerpo tabla innerTabla20"
                style="
                  width: 100%;
                  height: 100%;
                  font-weight: bold;
                  position: relative;
                "
              >
                <div style="position: absolute; margin-left: 10px">
                  <div id="aspectoDiv"></div>
                  <div
                    id="nivel"
                    style="position: absolute; top: 0; left: 0"
                  ></div>
                </div>
                <table
                  style="
                    width: 100%;
                    overflow: hidden;
                    z-index: 1;
                    position: relative;
                  "
                >
                  <tbody>
                    <tr>
                      <td width="50%">
                        <table class="tablaIn">
                          <tbody>
                            <tr>
                              <td>{{ $t("attr.fuerza") }}:</td>
                              <td style="text-align: right">
                                {{ Math.round(item.fuerza) }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("attr.magia") }}:</td>
                              <td style="text-align: right">
                                {{ Math.round(item.magia) }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("attr.agilidad") }}:</td>
                              <td style="text-align: right">
                                {{ Math.round(item.agilidad) }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("attr.reflejos") }}:</td>
                              <td style="text-align: right">
                                {{ Math.round(item.reflejos) }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("attr.constitucion") }}:</td>
                              <td style="text-align: right">
                                {{ Math.round(item.constitucion) }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("attr.defensa") }}:</td>
                              <td style="text-align: right">
                                {{ Math.round(item.defensa) }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("attr.reaccion") }}:</td>
                              <td style="text-align: right">
                                {{ Math.round(item.reaccion) }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("common.avg") }}:</td>
                              <td style="text-align: right">
                                {{ getMedia(item.media) }}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </td>

                      <td width="50%">
                        <table class="tablaIn">
                          <tbody>
                            <tr>
                              <td>{{ $t("cat.race") }}:</td>
                              <td style="text-align: right">{{ item.raza }}</td>
                            </tr>
                            <tr>
                              <td>{{ $t("cat.class") }}:</td>
                              <td style="text-align: right">
                                {{ getClaseName(item.clases || "") || item.clase || "-" }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("cat.element") }}:</td>
                              <td style="text-align: right">
                                {{ item.elemento || "-" }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("cat.mutation") }}:</td>
                              <td style="text-align: right">
                                {{ item.mutacion || "-" }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("common.age") }}:</td>
                              <td style="text-align: right">
                                {{ getEdad(item.edad) }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("common.battles") }}:</td>
                              <td style="text-align: right">
                                {{ item.batallas }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("common.kills") }}:</td>
                              <td style="text-align: right">
                                {{ item.bajas }}
                              </td>
                            </tr>
                            <tr>
                              <td>{{ $t("common.value") }}</td>
                              <td style="text-align: right">
                                {{ item.precio || 50 }}
                                <span
                                  class="minBoton"
                                  style="font-size: 12px; padding: 0 0.4em"
                                  @click="vender(item)"
                                >
                                  <span v-if="venderLodaing">
                                    <v-progress-circular
                                      color="primary"
                                      indeterminate
                                    />
                                  </span>
                                  <span v-else> {{ $t("squad.sell") }} </span>
                                </span>
                              </td>
                            </tr>
                          </tbody>
                        </table>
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

    <entreno />
  </div>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import swal from "@/libraries/sweetalert";

import entreno from "@/components/entreno.vue";
import CriaturaIconos from "@/components/CriaturaIconos.vue";

import { API_URL } from "@/assets/js/utils";
import { getEdad, getMedia, setNivel, getNombre, getClaseName } from "@/assets/js/common";

import perfilStore from "@/store/perfil";

import { Criatura } from "../../../api/src/models/criatura";

export default Vue.extend({
  name: "Equipo",
  components: {
    entreno,
    CriaturaIconos,
  },
  data() {
    const data = {
      expanded: [],
      loadingCriaturas: true,
      venderLodaing: false,
    };
    return data as typeof data & {
      criaturas?: Criatura[];
    };
  },
  computed: {
    usuarioId: () => perfilStore.usuarioId,
    criaturasHeaders(): any[] {
      return [
        { value: "nombre", text: this.$t("common.name") },
        { value: "raza", text: "" },
        { value: "media", text: "Ø", align: "end" },
        { value: "edad", text: this.$t("common.age"), align: "end" },
        { value: "actions", text: "", sortable: false },
      ];
    },
  },
  activated() {
    const ac = (this as any).$asyncComputed;
    if (ac && ac.criaturas && typeof ac.criaturas.update === "function") {
      ac.criaturas.update();
    }
  },
  asyncComputed: {
    criaturas: {
      async get() {
        const uid = this.usuarioId;
        if (!uid) return [];
        this.loadingCriaturas = true;
        try {
          const req = API_URL + "/criaturas/usuario";
          const response = await axios.get(req);
          return (response && response.data) || [];
        } finally {
          this.loadingCriaturas = false;
        }
      },
      default: [],
    },
  },
  methods: {
    getEdad,
    getMedia,
    setNivel,
    getNombre,
    getClaseName,
    async vender(criatura: Criatura): Promise<void> {
      const criaturas = this.criaturas;
      const precio = criatura.precio || 50;

      if (!criaturas) {
        return;
      }

      const ok = await swal(
        this.$t("squad.sellConfirm", { price: precio }),
        "",
        "warning"
      );
      if (!ok) return;

      const req = API_URL + "/criaturas/vender/" + criatura.id;

      this.venderLodaing = true;
      const response = await axios.post(req);
      this.venderLodaing = false;

      if (response && response.data) {
        perfilStore.perfil = response.data;
        const index = criaturas.findIndex((c) => c.id == criatura.id);
        if (index !== -1) {
          criaturas.splice(index, 1);
        }
        perfilStore.refreshEquipo();
      }
    },
  },
});
</script>

<style>
.equipo-layout {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  align-items: start;
}

@media (min-width: 960px) {
  .equipo-layout {
    grid-template-columns: minmax(0, 1.55fr) minmax(300px, 1fr);
  }
}

.equipo-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.equipo-card-head .minBoton {
  text-decoration: none;
}

.subtitulo {
  padding-left: 5px;
  padding-right: 13px;
}
#paginaEquipo #bloque .cuerpo {
  top: 60px;
  overflow-y: scroll;
  padding: 0 5px;
}
#paginaEquipo #bloque .cuerpo > div {
  margin: 0 !important;
}
#paginaEquipo tableEquipo .apodo {
  font-weight: bold;
}
#paginaEquipo #apodoDetalles {
  display: inline-block;
  min-width: 10px;
}
</style>