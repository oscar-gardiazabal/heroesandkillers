<template>
  <div>
    <div id="division" class="contenedor">
      <div class="titulo">
        <span>LIGA</span>

        <span id="divisionSelect">
          <input id="divisionMapa" class="tituloInput" type="text" />
          <input id="subdivisionMapa" class="tituloInput" type="text" />
          <img
            id="busquedaDivision"
            class="icon"
            src="~/assets/img/iconos/iconoLupa.png"
          />
        </span>

        <div class="botonRight" @click="calendarioModel = true">
          <div id="swipCalendario">calendario</div>
        </div>
      </div>

      <table width="100%">
        <tr>
          <td style="vertical-align: top">
            <div class="cuerpo tabla">
              <table id="tablaLiga">
                <thead class="thead subtitulo">
                  <tr>
                    <th id="ordenar" class="pos" style="text-align: center">
                      Po
                    </th>
                    <th>Equipo</th>
                    <th>Punt.</th>
                    <th style="text-align: right">Vict.</th>
                  </tr>
                </thead>
                <tbody class="tbody">
                  <tr v-for="eq in liga" :key="eq.id">
                    <td>{{ eq.posicion }}</td>
                    <td>{{ eq.id }}</td>
                    <td>{{ eq.puntos.split(",")[0] }}</td>
                    <td>{{ eq.puntos.split(",").pop() }}</td>
                    <td>
                      <v-btn icon :to="'/contacto/' + eq.id">
                        <v-icon small>mdi-eye</v-icon>
                      </v-btn>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </td>
        </tr>
      </table>
    </div>

    <div id="foro" class="contenedor">
      <!--<div class="cuerpo">-->
      <!--<div id="comentarios" class="scrollComentarios" style="width: 100%">-->
      <div id="mensajes" style="padding: 0 5px"></div>
      <!--</div>-->
      <div id="textarea" style="left: 3px; right: 3px">
        <div>
          <textarea id="mensaje" rows="1" style="min-height: 30px"></textarea>
          <div
            id="mensajeBoton"
            @click="enviarMensajePrensa"
            style="line-height: 30px"
          >
            >
          </div>
        </div>
      </div>
      <!--</div>-->
    </div>

    <!-- <div id="listaBatallas" class="pageRight"> -->
    <v-navigation-drawer fixed temporary right v-model="calendarioModel">
      <v-card>
        <!-- <div class="fixed">
          <div class="tabla"> -->
        <table class="tbody">
          <tbody>
            <tr v-for="batalla in calendarioDivision" :key="batalla.id">
              <td>{{ batalla.eqLocName }}</td>
              <td>-</td>
              <td>{{ batalla.eqVisName }}</td>
              <td>{{ batalla.resultado.split("-")[0] }}</td>
              <td>{{ batalla.resultado.split("-")[1] }}</td>
              <td>
                <v-btn icon :to="'/batallas/' + batalla.id"
                  ><v-icon small>mdi-eye</v-icon></v-btn
                >
              </td>
            </tr>
          </tbody>
        </table>
        <div style="float: right">
          <v-btn to="/contacto/contacto-calendario"> Calendario </v-btn>
        </div>
        <!-- </div>
        </div> -->
      </v-card>
    </v-navigation-drawer>
    <!-- </div> -->
  </div>
</template>

<script lang="ts">
import * as $ from "jquery";
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";

import { API_URL } from "@/assets/js/utils";

import {
  reloadTablas,
  aviso,
  sortElements,
  getFechaCompletaBySeconds,
  getFechaBySeconds,
} from "@/assets/js/common";

import {
  getLiga,
  cargar,
  getBatallaVisible as getBatalla,
  getMensajesPrensa,
} from "@/assets/js/ajax";

export default Vue.extend({
  data() {
    return {
      calendarioModel: false,
      divisionMax: 0,
      subdivisionMax: 0,
      multDivisiones: 3,
      // container: "",
      // stageMapa: "",
      castillos: "",
      clearOldBatallasCalled: false,
    };
  },
  computed: {
    global: () => globalStore.global,
    perfilDivision(): number | undefined {
      const global = this.global;
      return global.perfil.division.division;
    },
    division(): number | undefined {
      const global = this.global;
      if (!global) return;
      return global.division;
    },
    liga(): any[] {
      const global = this.global;
      const liga = global.liga || [];
      return liga.sort((a, b) => a.posicion - b.posicion);
    },
    calendarioDivision(): any[] {
      const global = this.global;
      return global.calendarioDivision || [];
    },
  },
  created() {
    // this.listarBatallas("liga");
    // this.mostrarPrensa();
    // this.divisiones();
    // this.subdivisiones();
    // this.events();
    // this.sizes();
  },
  methods: {
    divisiones() {
      var ths = this;
      const global = globalStore.global;

      var resultado = 0;
      var numDivision = 0;
      var numSubdivision = 0;
      while (resultado < global.division) {
        numSubdivision = global.division - resultado;
        resultado = resultado + Math.pow(4, numDivision);
        numDivision++;
      }
      $("#divisionMapa").val(numDivision);
      $("#subdivisionMapa").val(numSubdivision);

      resultado = 0;
      while (resultado < global.divisiones) {
        resultado = resultado + Math.pow(ths.multDivisiones, ths.divisionMax);
        ths.divisionMax++;
      }
    },
    subdivisiones() {
      var ths = this;
      ths.subdivisionMax = Math.pow(
        ths.multDivisiones,
        $("#divisionMapa").val() - 1
      );
      if ($("#subdivisionMapa").val() > ths.subdivisionMax) {
        $("#subdivisionMapa").val(1);
      }
    },
    async mostrarLiga() {
      var ths = this;

      const liga = await getLiga(ths.division);
      if (liga) this.liga = liga;

      const global = globalStore.global;

      $("#tablaLiga tbody").html("");

      const tablaLiga = document && document.querySelector("#tablaLiga");
      var table = tablaLiga && tablaLiga.getElementsByTagName("tbody")[0];

      for (const eq of this.liga) {
        var $row = $(
          "<tr class='UnHighLight'" +
            " onMouseOver='HighLight(this)'" +
            " onMouseOut='UnHighLight(this)'" +
            " onclick='Select(this)'" +
            " ondblclick='mapaJs.contacto('" +
            eq.id +
            "')'>"
        ).appendTo(table);

        if (eq.username === global.perfil.username) {
          $row.css("color", "gold");
        }

        var pos = $("<td pos='" + eq.posicion + "'>").appendTo($row);
        $("<div>" + eq.posicion + "</div>").appendTo(pos);

        $("<td style='font-weight:bold'>" + eq.username + "<div>").appendTo(
          $row
        );

        var $p1 = $("<td>").appendTo($row);
        var $p2 = $("<td>").appendTo($row);

        var puntos = eq.puntos;
        if (typeof puntos !== "undefined") {
          $p1.html("<div>" + puntos.split(",")[1] + "</div>");
          $p2.html("<div>" + puntos.split(",")[0] + "</div>");
        } else {
          $p1.html("<div>0-0</div>");
          $p2.html("<div>0</div>");
        }
      }

      reloadTablas();
      sortElements($("#ordenar"), false);

      //mapCreator.show();
    },
    async mostrarPrensa(division?) {
      const global = globalStore.global;

      if (this.division == this.perfilDivision) {
        $("#textarea").css("display", "inherit");
      } else {
        $("#textarea").css("display", "none");
      }

      const mensajes = await getMensajesPrensa(division);
      var contenedor = $("#mensajes").html("");
      for (var j = 0; j < mensajes.length; j++) {
        // //CHECK IS IN MONTH -> CLEAN DATA
        // var d = new Date();
        // d.setDate(1);
        // d.setHours(0);
        // d.setMinutes(0);
        // if (mensajes[j].fecha < d.getTime() / 1000) {
        //   d.setDate(d.getDate() - 1);
        //   if (
        //     mensajes[j].fecha < d.getTime() / 1000 &&
        //     !this.clearOldMessagesCalled
        //   ) {
        //     this.clearOldMessagesCalled = true;
        //     //                            ajax.call("clearOldBatallas");
        //     //TODO: CLEAR OLD MESSAGES
        //   }
        //   continue;
        // }
        // //

        var div = $("<div>");

        var p = $("<p>");
        p.addClass("comentarioUsuario");
        var fecha = getFechaBySeconds(mensajes[j].fecha);
        p.text(fecha + " . " + mensajes[j].emisorName);
        var p2 = $("<p>");
        p2.addClass("comentarioTexto");
        p2.text(mensajes[j].mensaje);
        div.append(p);
        div.append("<br>");
        div.append(p2);
        contenedor.append(div);
        contenedor.append("<br>");

        if (mensajes[j].emisorName == global.perfil.username) {
          p.css("color", "gold");
        }
      }
      if (mensajes.length === 0) {
        var div = $("<div>");
        var p = $("<p>");
        p.addClass("comentarioTexto");
        p.text("No hay mensajes en el foro, escribe tú el primer mensaje!");
        div.append(p);
        contenedor.append(div);
      }
      reloadTablas();
    },
    async getCalendarioDivision() {
      const global = globalStore.global;
      if (global && global.division == this.division) return;

      if (!this.division) {
        console.log("getCalendarioDivision !this.division");
        return;
      }

      const req =
        API_URL + "/calendario/getCalendarioDivision?division=" + this.division;
      const response = await axios.get(req);
      const data = response.data;

      if (data) this.calendarioDivision = JSON.parse(data);
    },
    async listarBatallas(tipo: string) {
      await this.getCalendarioDivision();
      const calendarioDivision = this.calendarioDivision;

      this.mostrarLiga();

      let rowCount = 0;
      let scroll = 0;
      let scrollSelected = false;
      let dias = 0;
      let disputados = true;
      let hoy = false;

      for (let i = 0; i < calendarioDivision.length; i++) {
        //ASK SERVER UPDATE IF OLD IS SHOWING!
        const batalla = this.calendarioDivision[i];
        const d = new Date();
        d.setDate(1);
        d.setHours(0);
        d.setMinutes(0);

        if (batalla.fecha < d.getTime() / 1000) {
          d.setDate(d.getDate() - 1);
          if (
            batalla.fecha < d.getTime() / 1000 &&
            !this.clearOldBatallasCalled
          ) {
            this.clearOldBatallasCalled = true;

            await axios.post(API_URL + "/clearOldBatallas");
          }
          continue;
        }

        if (this.calendarioDivision[i].tipo === tipo) {
          //add DATA row
          if (dias !== this.calendarioDivision[i].fecha) {
            const row = listaBatallas.insertRow(rowCount);
            row.setAttribute("class", "UnHighLight saltoCalendario");
            row.setAttribute("onMouseOver", "HighLight(this)");
            row.setAttribute("onMouseOut", "UnHighLight(this)");

            if (disputados) {
              $(row).addClass("calendarioAnterior");
            } else {
              $(row).addClass("calendarioPosterior");
            }

            var cell0 = row.insertCell(0);
            cell0.colSpan = "4";

            const fecha = getFechaCompletaBySeconds(
              this.calendarioDivision[i].fecha
            );

            cell0.innerHTML = fecha;
            $(cell0).addClass("fechaCell");
            rowCount++;
          }

          const row = listaBatallas.insertRow(rowCount);
          row.setAttribute("class", "UnHighLight");
          row.setAttribute("onMouseOver", "HighLight(this)");
          row.setAttribute("onMouseOut", "UnHighLight(this)");
          row.setAttribute("onclick", "Select(this)");

          var cell1 = row.insertCell(0);
          cell1.innerHTML = this.calendarioDivision[i].eqLocName;

          var cell2 = row.insertCell(1);
          cell2.innerHTML = this.calendarioDivision[i].eqVisName;

          var cell3 = row.insertCell(2);
          $(cell3).css("font-weight", "bold");
          cell3.innerHTML = "-";

          var td = $("<td>").appendTo(row);

          if (typeof this.calendarioDivision[i].resultado !== "undefined") {
            var result = this.calendarioDivision[i].resultado;
            cell3.innerHTML = result;
            if (result.split("-")[0] > result.split("-")[1]) {
              $(cell1).css("color", "gold");
            } else if (result.split("-")[1] > result.split("-")[0]) {
              $(cell2).css("color", "gold");
            }
          } else {
            if (scrollSelected === false) {
              scroll = rowCount * 23;
              scrollSelected = true;
            }
          }

          //load battle
          if (this.calendarioDivision[i].calculos > 0) {
            var img = $("<div>").appendTo(td);
            img.addClass("icon ico_lupa");
            img.attr(
              "onclick",
              "cargar('batallas'); mapaJs.getBatallaLista(" + i + ")"
            );
          } else {
            if (typeof this.calendarioDivision[i].resultado === "undefined") {
              if (hoy === false) {
                var rowHoy = $(listaBatallas)
                  .find("tr")
                  .eq($(row).index(this) - 1);
                $(rowHoy).removeClass("calendarioPosterior");
                $(rowHoy).addClass("calendarioProximo");
                hoy = true;
              }
              disputados = false;
            }
          }
          rowCount++;
          dias = this.calendarioDivision[i].fecha;
        }
      }

      // reloadTablas();
      $("#listaBatallas .scrollTablaLista").scrollTop(scroll - 185);
      //FIN DEL ANUNCIO
      $("#anuncio")
        .parent()
        .find(".ui-dialog-titlebar .ui-dialog-titlebar-close")
        .css("display", "inherit");

      $("#anuncio").dialog("close");
      //
    },
    async enviarMensajePrensa() {
      const division = this.division;

      var mensaje = $("#mensaje").val();

      if (!mensaje) {
        aviso("No puedes publicar un mensaje vacío");
        return;
      }

      await axios.post(url + "enviarMensajePrensa", { mensaje });

      $("#mensaje").val("");
      $("#mensaje").keyup();

      this.mostrarPrensa(division);
    },
    events(): void {
      var ths = this;
      $("#divisionMapa").change(function () {
        if ($("#divisionMapa").val() > ths.divisionMax) {
          $("#divisionMapa").val(ths.divisionMax);
        }
        if ($("#divisionMapa").val() < 1) {
          $("#divisionMapa").val(1);
        }
        ths.subdivisiones();
      });
      $("#subdivisionMapa").change(function () {
        if ($("#subdivisionMapa").val() > ths.subdivisionMax) {
          $("#subdivisionMapa").val(ths.subdivisionMax);
        }
        if ($("#subdivisionMapa").val() < 1) {
          $("#subdivisionMapa").val(1);
        }
      });
      $("#flechaDivisionLeft").click(function () {
        if ($("#divisionMapa").val() > 1) {
          $("#divisionMapa").val($("#divisionMapa").val() - 1);
          ths.subdivisiones();
        }
      });
      $("#flechaDivisionRight").click(function () {
        if (ths.divisionMax > $("#divisionMapa").val()) {
          $("#divisionMapa").val(parseInt($("#divisionMapa").val()) + 1);
          ths.subdivisiones();
        }
      });
      $("#flechaSubdivisionLeft").click(function () {
        if ($("#subdivisionMapa").val() > 1) {
          $("#subdivisionMapa").val($("#subdivisionMapa").val() - 1);
        }
      });
      $("#flechaSubdivisionRight").click(function () {
        if (ths.subdivisionMax > $("#subdivisionMapa").val()) {
          $("#subdivisionMapa").val(parseInt($("#subdivisionMapa").val()) + 1);
        }
      });
      $("#busquedaDivision").click(async function () {
        var divisionMostrar = 0;
        for (var i = 0; i < $("#divisionMapa").val() - 1; i++) {
          divisionMostrar = divisionMostrar + Math.pow(4, i);
        }

        const division =
          divisionMostrar + parseInt($("#subdivisionMapa").val());
        globalStore.global.division = division;

        const liga = await getLiga(division);
        if (!liga) {
          alert("la división seleccionada no existe");
          return;
        }

        ths.liga = liga;
        // ths.mapa = JSON.stringify(liga.mapa);
        // ths.container.removeAllChildren();
        // ths.stageMapa.removeAllChildren();
        // ths.castillos = [];
        ths.listarBatallas("liga");
        ths.mostrarPrensa();
      });

      //  $("#foroExpand").click(function() {
      //      expandForo();
      //  });
      //  $("#foro").dblclick(function() {
      //      expandForo();
      //  });

      //  function expandForo() {
      //      $("#foro").toggleClass("foroSize");
      //  }

      // auto adjust the height of
      $("#mensaje").on("keyup", function () {
        $(this).height(0);
        const alt = this.scrollHeight + 10;
        $(this).height(alt);
        $("#mensajeBoton").css("line-height", alt + "px");
      });
      $("#mensaje").keyup();
    },
    sizes() {
      $("#foro").height($("#contenidos").height() - 335);
      //$("#foro").addClass("foroSize");
    },
    getBatallaLista(i) {
      const calendario = this.calendarioDivision[i];
      getBatalla(calendario);
    },
    contacto(id) {
      const global = globalStore.global;
      global.contactoId = id;
      cargar("contacto");
    },
  },
});
</script>

<style>
#tablaLiga {
  width: 100%;
}
#tablaLiga td {
  padding: 0 6px;
}
#foro {
  flex-grow: 1;
  margin-top: 5px;
  overflow: hidden;
}
#foro #textarea {
  position: absolute;
}
#division .cuerpo {
  position: relative;
  margin-top: 7px;
}
.verBatalla:hover {
  background-color: rgb(200, 150, 0);
}
#mensajes {
  position: absolute;
  right: 0;
  left: 0;
  top: 1px;
  bottom: 36px;
  overflow-y: scroll;
  overflow-x: hidden;
}
#mensajeBoton > div {
  margin: 50%;
  transform: translate(-50%, -50%);
}
</style>