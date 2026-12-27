<template>
  <div class="grid_12 contenedor" id="bloquePrincipal" style="height: 100%">
    <div class="cuerpo tabla">
      <div class="subtitulo">
        <table class="thead">
          <thead>
            <tr>
              <th class="arrows" style="width: 180px">Nombre</th>
              <th class="innerHTML arrows" style="width: 20px">Ra</th>
              <th class="innerHTML arrows" style="width: 20px">Cl</th>
              <th class="innerHTML arrows" style="width: 20px">El</th>
              <th class="innerHTML arrows" style="width: 20px">Mu</th>
              <th class="numero arrows" style="width: 40px">Edad</th>
              <th class="decimal arrows" style="width: 40px">Media</th>
              <th class="numero arrows" style="width: 40px">Nivel</th>
              <th class="numero arrows" style="width: 40px">Físico</th>
              <th class="numero arrows" style="width: 40px">Frescura</th>
              <th class="numero arrows" style="width: 40px">Bajas</th>
              <th class="decimal arrows" style="width: 40px">Ratio</th>
              <th class="numero arrows" style="width: 40px">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="criatura in equipo" :key="criatura.id">
              <td>{{ criatura.nombre }}</td>
              <td>{{ criatura.raza }}</td>
              <td>{{ criatura.clase }}</td>
              <td>{{ criatura.elemento }}</td>
              <td>{{ criatura.mutacion }}</td>
              <td>{{ criatura.edad }}</td>
              <td>{{ criatura.media }}</td>
              <td>{{ criatura.nivel }}</td>
              <td>{{ criatura.fisico }}</td>
              <td>{{ criatura.frescura }}</td>
              <td>{{ criatura.bajas }}</td>
              <td>{{ criatura.ratio }}</td>
              <td>{{ criatura.valor }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import * as $ from "jquery";
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";

import { API_URL } from "@/assets/js/utils";
import { detalleCriatura } from "@/assets/js/base";

import {
  setRazaImg,
  setElemImg,
  setNivel,
  getEdad,
  setMutaImg,
  setClaseImg,
  getMedia,
  getRatio,
  getPrecio,
  numero,
} from "@/assets/js/common";


const global = globalStore.global;

import { Criatura } from "../../../../api/src/models/criatura";

export default Vue.extend({
  name: "ContactoEquipo",
  data() {
    const data = {
      canvas: document.createElement("canvas"),
    };
    return data as typeof data & {
      equipo?: Criatura[];
    };
  },
  computed: {
    contactoId(): string {
      return this.$route.params.id;
    },
    contacto(): any {
      return global.contacto;
    },
  },
  asyncComputed: {
    async equipo(): Promise<Criatura[]> {
      const contactoId = this.contactoId;
      const response = await axios.get(API_URL + "/criaturas/usuario/" + contactoId);
      return response.data;
    },
  },
  created() {
    // this.mostrarEquipo();
    // this.iniciarCanvas();
  },
  methods: {
    iniciarCanvas() {
      this.canvas.width = 100;
      this.canvas.height = 150;
      $("#aspectoDiv").append(this.canvas);
      $(this.canvas).attr("id", "aspecto");
      this.stage = new createjs.Stage(this.canvas);
    },
    mostrarEquipo() {
      var obj = this.equipoContacto;

      var table = $("#table1 tbody").get(0);
      var rowCount = $(table).find("tr").length;

      for (let i = 0; i < obj.length; i++) {
        var row = table.insertRow(rowCount);

        $(row).attr("i", i);
        $(row).attr("obj", "equipoContacto");
        $(row).attr("class", "UnHighLight");
        $(row).attr("onMouseOver", "HighLight(this)");
        $(row).attr("onMouseOut", "UnHighLight(this)");
        $(row).attr(
          "onclick",
          "Select(this), contactoEquipoJs.detalle(" + i + ")"
        );

        $(row).attr("ondblclick", "detalles()");

        var td1 = $("<td>");
        $(row).append(td1);
        td1.html("<div>" + obj[i].nombre + "</div>");

        var td2 = $("<td>");
        $(row).append(td2);
        setRazaImg(td2[0], obj[i].raza);

        var td3 = $("<td>");
        $(row).append(td3);
        setClaseImg(td3[0], obj[i].clases.split(";")[0].split(":")[0]);

        var td4 = $("<td>");
        $(row).append(td4);
        setElemImg(td4[0], obj[i].elemento);

        var td5 = $("<td>");
        $(row).append(td5);
        setMutaImg(td5[0], obj[i].mutacion);

        var td6 = $("<td>");
        $(row).append(td6);
        td6.html("<div>" + getEdad(obj[i].edad) + "</div>");

        var td7 = $("<td>");
        $(row).append(td7);
        td7.html("<div>" + getMedia(obj[i].media) + "</div>");

        var td8 = $("<td>");
        $(row).append(td8);
        var div = $("<div>");
        td8.html(div);
        setNivel(div, obj[i].exp);

        var td9 = $("<td>");
        $(row).append(td9);
        var fisico = obj[i].fisico;
        if (!fisico) {
          fisico = "";
        }
        td9.html("<div>" + fisico + "</div>");

        var td10 = $("<td>");
        $(row).append(td10);
        td10.html("<div>" + obj[i].frescura + "</div>");

        var td11 = $("<td>");
        $(row).append(td11);
        td11.html("<div>" + obj[i].bajas + "</div>");

        var td12 = $("<td>");
        $(row).append(td12);
        td12.html("<div>" + getRatio(obj[i].bajas, obj[i].muertes) + "</div>");

        var td13 = $("<td>");
        $(row).append(td13);
        if (global.contacto.id === global.perfil.id) {
          td13.html("<div>" + numero(getPrecio(obj[i].pujas)) + "</div>");
          td13.attr("style", "text-align:right");
        } else {
          td13.html("<div>-</div>");
        }
      }
    },
    detalle(i) {
      global.criatura = this.equipoContacto[i];
      detalleCriatura(
        global.criatura,
        this.stage,
        "#contenidosContacto .detalleCriatura"
      );
    },
  },
});
</script>