<template>
  <div>
    <div id="pestanas" class="grid_12">
      <div
        id="contactoTraspasos"
        class="tituloPestana"
        onclick="contactoJs.pestanaContacto('contactoTraspasos');"
      >
        Traspasos
      </div>
      <div
        id="contactoEquipo"
        class="tituloPestana"
        onclick="contactoJs.pestanaContacto('contactoEquipo');"
      >
        Equipo
      </div>
      <div
        id="contactoCalendario"
        class="tituloPestana"
        onclick="contactoJs.pestanaContacto('contactoCalendario');"
      >
        Calendario
      </div>
      <div
        id="contactoResumen"
        class="tituloPestana"
        onclick="contactoJs.pestanaContacto('contactoResumen');"
      >
        Resumen
      </div>
    </div>

    <div style="height: 100%" id="contenidosContacto"></div>
  </div>
</template>

<script lang="ts">
import * as $ from "jquery";
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";

import { API_URL } from "@/assets/js/utils";
import { cargar } from "@/assets/js/ajax";



export default Vue.extend({
  async mounted() {
    const global = globalStore.global;

    const equipoContacto = await contactoJs.getEquipoContacto();
    global.equipoContacto = equipoContacto;

    const perfil = await contactoJs.getPerfilContacto();
    if (!perfil) {
      return;
    }

    global.perfilContacto = perfil;
    $("#nombreContacto").text(perfil.nombreId);

    await contactoJs.getTrofeos(perfil);

    contactoJs.pestanaObjetivo();
    contactoJs.medidas();
  },
});

var contactoJs = {
  async getEquipoContacto() {
    const global = globalStore.global;

    if (global.perfil.id == global.contactoId) return global.equipo;

    const response = await axios.get(
      API_URL + "/getEquipoContacto?id=" + global.contactoId
    );
    const json = response.data;

    var equipo;
    try {
      equipo = JSON.parse(json);
    } catch (e) {
      console.log("getPerfilContacto:() ERROR");
      return;
    }
    return equipo;
  },
  medidas() {
    $("#contenidosContacto").height($("#contenidosContacto").height() - 30);
  },
  async getPerfilContacto() {
    const global = globalStore.global;
    const perfil = global.perfil;
    const contactoId = global.contactoId;

    if (perfil.id == contactoId) return perfil;

    const response = await axios.get(
      url + "getPerfilContacto?id=" + contactoId
    );
    return response.data;
  },
  async getTrofeos(perfil) {
    const global = globalStore.global;
    const contactoId = global.contactoId;

    if (perfil.trofeos) return perfil.trofeos;

    const response = await axios.get(url + "getTrofeos?id=" + contactoId);
    const trofeos = response.data;

    if (!trofeos) {
      return;
    }

    perfil.trofeos = trofeos;
  },
  pestanaObjetivo() {
    const global = globalStore.global;
    const pagObjetivo = global.paginaObjetivo;

    if (!pagObjetivo) {
      this.pestanaContacto("contactoResumen");
    } else {
      this.pestanaContacto(pagObjetivo);
      global.paginaObjetivo = "";
    }
  },
  pestanaContacto(pest) {
    if (!pest) {
      return;
    }
    console.log("pestanaContacto() " + pest);

    //contactoCargar(pest);
    cargar(pest, "#contenidosContacto");

    $(".tituloPestana").removeClass("pestanaSelected");
    $("#" + pest).addClass("pestanaSelected");
  },
};
</script>