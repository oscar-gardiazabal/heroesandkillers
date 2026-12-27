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
              <td style="text-align: right">{{ setNivel(item.exp) }}</td>
              <td style="text-align: right">{{ getEdad(item.edad) }}</td>
            </tr>
          </template>
        </v-data-table>
      </v-tab-item>

      <v-tab-item>
        <div>
          <div id="alineacionCanvasAcademia" class="contenedor">
            <div class="titulo">
              <span> {{ $t("academy.lineupTitle") }} </span>
              <div
                id="academiaAlineacion"
                class="minBoton"
                style="float: right"
                @click="$router.push('/academia')"
              >
                {{ $t("nav.academy") }}
              </div>
            </div>
            <div>
              <canvas id="canvasAlineacionAcademia" />
            </div>
          </div>

          <div id="equipoAlineacionAcademia" class="pageRight"></div>

          <div v-show="select" id="atributos" class="pageRight">
            <div class="titulo">
              <div id="atributoTitulo"></div>
            </div>

            <p>{{ $t("lineup.attitude") }}:</p>
            <div class="select">
              <select id="actitud">
                <option value="agresivo">{{ $t("lineup.attAggressive") }}</option>
                <option value="moderado" selected="selected">
                  {{ $t("lineup.attModerate") }}
                </option>
                <option value="cauto">{{ $t("lineup.attCautious") }}</option>
              </select>
            </div>

            <p>{{ $t("lineup.class") }}:</p>
            <div class="select">
              <select id="clase">
                <option value="barbaro" selected="selected">
                  {{ $t("class.barbaro") }}
                </option>
                <option value="arquero">{{ $t("class.arquero") }}</option>
                <option value="mago">{{ $t("class.mago") }}</option>
                <option value="paladin">{{ $t("class.paladin") }}</option>
                <option value="shinobi">{{ $t("class.shinobi") }}</option>
                <option value="healer">{{ $t("class.healer") }}</option>
              </select>
            </div>

            <p class="botones">
              <span class="boton" @click="saveAlin">
                {{ $t("common.save") }}
              </span>
            </p>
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
                {{ item.resultado }}
              </td>
              <td>{{ getFechaBySeconds(item.fecha) }}</td>
              <td>
                <v-icon @click="$router.push('/batallas/' + item.id)">
                  mdi-eye
                </v-icon>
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
      tab: "equipo",
      select: "",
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
    headers(): any[] {
      return [
        { value: "nombre", text: this.$t("common.name") },
        { value: "raza", text: "" },
        { value: "media", text: "Ø" },
        { value: "edad", text: this.$t("common.age") },
      ];
    },
    batallasHeaders(): any[] {
      return [
        { value: "eqLocId", text: this.$t("league.home") },
        { value: "eqVisId", text: this.$t("league.away") },
        { value: "resultado", text: this.$t("league.result") },
        { value: "fecha", text: "" },
      ];
    },
    division(): number | undefined {
      const perfil = this.perfil;
      if (!perfil) return;
      return perfil.division;
    },
  },
  asyncComputed: {
    criaturas: {
      async get() {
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
    async saveAlin(): Promise<void> {
      const criaturas = this.criaturas;

      if (!criaturas) {
        swal("!criaturas");
        return;
      }

      const alineacion: any[] = [];
      for (const criatura of criaturas) {
        var x = criatura.parent.i;
        var y = criatura.parent.j;

        var id = criatura.id;
        var posicion = x * 5 + y;

        if (posicion >= 0 && posicion < 15) {
          var clase = criatura.clase;
          var actitud = criatura.actitud;
          alineacion.push({
            id: id,
            posicion: posicion,
            clase: clase,
            actitud: actitud,
          });
        }
      }

      await axios.post(API_URL + "/usuarios/me", {
        alinAcad: alineacion,
      });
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