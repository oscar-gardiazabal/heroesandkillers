<template>
  <div class="contenedor" id="bloquePrincipal">
    <div class="titulo">{{ $t("training.title") }}</div>

    <div class="cuerpo entreno-body">
      <div class="entreno-top">
        <div class="entreno-puntos">
          {{ $t("training.assigned") }}
          <b :style="13 == puntos ? 'color: #ffd56b' : 'color: #ff7b72'">{{ puntos }}</b> / 13
        </div>

        <v-spacer />

        <button
          type="button"
          class="minBoton"
          :disabled="13 != puntos"
          @click="asignarEntreno"
        >
          {{ $t("common.save") }}
        </button>
      </div>

      <v-divider />

      <div v-for="atr in atrs" :key="atr" class="entreno-row">
        <div class="entreno-label">
          {{ $t("attr." + atr) }}
        </div>

        <v-slider
          v-model="entreno[atr]"
          :tick-labels="[1, 2, 3, 4, 5]"
          max="4"
          step="1"
          ticks="always"
          tick-size="4"
          color="#ffd56b"
          track-color="rgba(255,255,255,0.18)"
        ></v-slider>

        <v-divider />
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

export default Vue.extend({
  name: "Entreno",
  data() {
    const data = {
      entreno: {},
      atrs: [
        "fuerza",
        "magia",
        "agilidad",
        "reflejos",
        "constitucion",
        "defensa",
        "reaccion",
      ],
    };
    return data as typeof data & {};
  },
  computed: {
    perfil: () => perfilStore.perfil,
    entrenoPerfil(): any[] | undefined {
      const perfil = this.perfil;
      if (!perfil) return;

      const json = perfil.entreno;
      if (!json) return;

      return JSON.parse(json);
    },
    puntos(): number {
      const entreno = this.entreno;

      let puntos = 0;
      for (const attr in entreno) {
        puntos += entreno[attr];
      }

      return puntos;
    },
  },
  watch: {
    entrenoPerfil: {
      immediate: true,
      handler(entrenoPerfil): void {
        if (entrenoPerfil) {
          this.entreno = entrenoPerfil;
        }
      },
    },
  },
  methods: {
    async asignarEntreno(): Promise<void> {
      const entreno = this.entreno;
      const entrenoJSON = JSON.stringify(entreno);
      await axios.post(API_URL + "/usuarios/me", {
        entreno: entrenoJSON,
      });

      swal(this.$t("common.done"), "", "success");
    },
  },
});
</script>

<style>
.entreno-body {
  padding: 14px 16px !important;
}
.entreno-top {
  display: flex;
  align-items: center;
  padding-bottom: 10px;
}
.entreno-puntos {
  font-size: 14px;
}
.entreno-row {
  padding-top: 8px;
}
.entreno-label {
  text-transform: capitalize;
  font-size: 13px;
  font-weight: 600;
  color: var(--hk-text);
  margin-bottom: -6px;
}
#entrenoChecks > div > div {
  display: inline-block;
  width: 100px;
  text-align: center;
  margin-bottom: 20px;
}

.visualize {
  margin-bottom: 50px;
  margin-top: 25px;
  margin-left: 10px;
}

.visualize .visualize-info {
  background: none !important;
}

.visualize ul.visualize-key .visualize-key-label {
  color: white !important;
}

#entrenoChecks .checkbox {
  margin: auto;
}

#selectEquipo {
  float: right;
  margin-right: 20px;
  margin-top: 3px;
  background: transparent;
  border-color: transparent;
  font-weight: bold;
}
</style>