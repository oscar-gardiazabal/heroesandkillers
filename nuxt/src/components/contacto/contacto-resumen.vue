<template>
  <div>
    <div class="grid_7" style="height: 100%">
      <div class="contenedor" id="bloquePrincipal" style="height: 100%">
        <div class="titulo">
          Página de contacto de
          <span class="nombreContacto">{{ username }}</span>
        </div>
        <div class="cuerpo tabla">
          <div class="scrollMazmorras">
            <table class="datos">
              <tr>
                <td>Posicion Ranking</td>
                <td id="ranking">{{ posicion }}</td>
              </tr>
              <tr>
                <td>Liga</td>
                <td id="liga">{{ liga }}</td>
              </tr>
              <tr>
                <td>Posición Liga</td>
                <td id="posicionLiga">{{ posicionLiga }}</td>
              </tr>
            </table>
          </div>

          <div style="position: absolute; bottom: 0; width: 100%">
            <span style="margin-left: 5px">Trofeos:</span>
            <hr style="border-color: rgba(255, 255, 255, 0.4)" />
            <div id="trofeos">
              <div v-for="trofeo in trofeos" :key="trofeo">
                <div
                  :class="'trofeo' + trofeo.tipo + trofeo.rango"
                  :title="trofeo.descripcion"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div id="escribirMensajeContacto" class="grid_5" style="height: 100%">
      <div class="contenedor" style="height: 100%">
        <div class="titulo">
          Escribir mensaje a <span class="nombreContacto">{{ username }}</span
          >:
        </div>
        <div class="cuerpo tabla">
          <div style="margin-top: 10px">
            <p>Asunto:</p>
            <textarea
              id="asunto"
              cols="25"
              rows="1"
              style="width: 99%; resize: none"
            ></textarea>
          </div>

          <div id="mensajeDiv" style="width: 99%">
            <p>Mensaje:</p>
            <textarea id="mensaje" cols="25" rows="5"></textarea>
            <div style="text-align: right">
              <button
                onclick="contactoResumenJs.enviarMensaje();"
                style="margin-top: 10px; margin-bottom: 10px"
              >
                Enviar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import * as $ from "jquery";
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import swal from "@/libraries/sweetalert";

import { error } from "@/assets/js/error";

const global = globalStore.global;

export default Vue.extend({
  name: "ContactoResumen",
  computed: {
    perfil(): any {
      return global.contacto;
    },
    username(): string {
      const perfil = this.perfil;
      if (!perfil) return "";
      return perfil.username || "";
    },
    posicion(): string {
      const perfil = this.perfil;
      if (!perfil) return "";
      return perfil.posicion;
    },
    resultado(): number | undefined {
      const perfil = this.perfil;
      if (!perfil) return;

      var liga = perfil.div;
      var division = 0;
      var resultado = 0;
      var siguiente = true;

      if (!liga) {
        return;
      }

      while (siguiente) {
        division++;
        if (resultado + Math.pow(4, division) > liga) {
          siguiente = false;
        } else {
          resultado = resultado + Math.pow(4, division);
        }
      }

      return resultado;
    },
    liga(): string {
      const resultado = this.resultado;
      const perfil = this.perfil;
      if (!resultado || !perfil) return "";

      var liga = perfil.div;
      var division = 0;

      const subdivision = liga - resultado;

      return division + ":" + subdivision;
    },
    posicionLiga(): number | string {
      const resultado = this.resultado;
      const perfil = this.perfil;
      if (!resultado || !perfil) return "";

      return perfil.posicion - resultado;
    },
    trofeos(): any[] {
      const perfil = this.perfil;
      if (!perfil) return [];
      return perfil.trofeos;
    },
  },
  methods: {
    async enviarMensaje() {
      var asunto = $("#asunto").val();
      var mensaje = $("#mensaje").val();

      if (asunto === "" || mensaje === "") {
        error("Faltan datos");
        return;
      }

      await axios.post("enviarPrivado", {
        asunto: asunto,
        mensaje: mensaje,
        receptorId: global.contacto.id,
      });

      swal("mensaje enviado");
      $("#asunto").val("");
      $("#mensaje").val("");
    },
  },
});
</script>

<style>
#escribirMensajeContacto textarea {
  background: rgba(255, 255, 255, 0.5);
}

#mensajeDiv #mensaje {
  width: 100%;
  resize: none;
}
</style>
