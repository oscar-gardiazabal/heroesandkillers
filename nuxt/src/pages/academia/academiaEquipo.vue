<template>
  <div>
    <div class="grid_9" style="height: 100%; position: relative">
      <div class="contenedor" id="bloque" style="height: 100%">
        <div class="titulo">
          ACADEMIA<span id="numCriaturasAcademia"></span>
        </div>
        <div class="cuerpo tabla">
          <div class="subtitulo">
            <table class="thead">
              <tr>
                <th class="arrows" style="width: 180px">Nombre</th>
                <th class="innerHTML arrows" style="width: 20px"></th>
                <th class="innerHTML arrows" style="width: 20px"></th>
                <th class="innerHTML arrows" style="width: 30px"></th>
                <th class="help numero arrows" style="width: 30px">
                  Fu<span>Fuerza</span>
                </th>
                <th class="help numero arrows" style="width: 30px">
                  Ma<span>Magia</span>
                </th>
                <th class="help numero arrows" style="width: 30px">
                  Ag<span>Agilidad</span>
                </th>
                <th class="help numero arrows" style="width: 30px">
                  Rf<span>Reflejos</span>
                </th>
                <th class="help numero arrows" style="width: 30px">
                  Co<span>Constitución</span>
                </th>
                <th class="help numero arrows" style="width: 30px">
                  Df<span>Defensa</span>
                </th>
                <th class="help numero arrows" style="width: 30px">
                  Rc<span>Reacción</span>
                </th>
                <th title="Nivel" class="numero arrows" style="width: 30px">
                  Nivel
                </th>
                <th class="numero arrows" style="width: 30px">Edad</th>
              </tr>
            </table>
          </div>
          <div class="scrollTabla">
            <table id="tableAcademia" class="tbody">
              <thead style="height: 0">
                <tr style="height: 0">
                  <th style="height: 0">
                    <input type="hidden" value="false" id="input" />
                  </th>
                </tr>
              </thead>
              <tbody></tbody>
            </table>
          </div>
        </div>
      </div>

      <div id="detalleCriatura" class="bloque contenedor movil">
        <div class="titulo">
          <span id="nombre"></span>
          <input id="apodoDetalles" class="apodoInput" type="text" />
          <div class="maximizar" onclick="detalles();"></div>
        </div>
        <div class="cuerpo tabla innerTabla20" style="font-weight: bold">
          <table style="height: 100%">
            <tbody>
              <tr>
                <td id="aspectoDiv" class="alturaCanvas" width="1%"></td>

                <td width="26.6%">
                  <table class="tablaIn">
                    <tbody>
                      <tr class="UnHighLight">
                        <td>Fuerza:</td>
                        <td id="fuerza" style="text-align: right"></td>
                        <td style="text-align: right">
                          <div class="observable"></div>
                        </td>
                      </tr>
                      <tr class="UnHighLight">
                        <td>Magia:</td>
                        <td id="magia" style="text-align: right"></td>
                        <td style="text-align: right">
                          <div class="observable"></div>
                        </td>
                      </tr>
                      <tr class="UnHighLight">
                        <td>Agilidad:</td>
                        <td id="agilidad" style="text-align: right"></td>
                        <td style="text-align: right">
                          <div class="observable"></div>
                        </td>
                      </tr>
                      <tr class="UnHighLight">
                        <td>Reflejos:</td>
                        <td id="reflejos" style="text-align: right"></td>
                        <td style="text-align: right">
                          <div class="observable"></div>
                        </td>
                      </tr>
                      <tr class="UnHighLight">
                        <td>Constitucion:</td>
                        <td id="constitucion" style="text-align: right"></td>
                        <td style="text-align: right">
                          <div class="observable"></div>
                        </td>
                      </tr>
                      <tr class="UnHighLight">
                        <td>Defensa:</td>
                        <td id="defensa" style="text-align: right"></td>
                        <td style="text-align: right">
                          <div class="observable"></div>
                        </td>
                      </tr>
                      <tr class="UnHighLight">
                        <td>Reacción:</td>
                        <td id="reaccion" style="text-align: right"></td>
                        <td style="text-align: right">
                          <div class="observable"></div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </td>
                <td width="26.6%">
                  <table class="tablaIn">
                    <tbody>
                      <tr class="UnHighLight">
                        <td>Nivel:</td>
                        <td
                          id="nivel"
                          colspan="2"
                          style="text-align: right"
                        ></td>
                        <!--<td style="text-align: right"><div class="no-observable"></div></td>-->
                      </tr>
                      <tr class="UnHighLight">
                        <td>Raza:</td>
                        <td
                          id="raza"
                          colspan="2"
                          style="text-align: right"
                        ></td>
                        <!--<td style="text-align: right"><div class="no-observable"></div></td>-->
                      </tr>
                      <tr class="UnHighLight">
                        <td>Elemento:</td>
                        <td id="elemento" style="text-align: right"></td>
                        <td style="text-align: right">
                          <div class="observable"></div>
                        </td>
                      </tr>
                      <tr class="UnHighLight">
                        <td>Mutación:</td>
                        <td id="mutacion" style="text-align: right"></td>
                        <td style="text-align: right">
                          <div class="observable"></div>
                        </td>
                      </tr>
                      <!-- <tr class="UnHighLight">
                        <td></td>
                        <td style="text-align: right">temp.</td>
                        <td style="text-align: right">total</td>
                      </tr> -->
                      <tr class="UnHighLight">
                        <td>Batallas:</td>
                        <!--<td id="batallasTemp" style="text-align: right;"></td>-->
                        <td
                          id="batallasTotal"
                          colspan="2"
                          style="text-align: right"
                        ></td>
                      </tr>
                      <tr class="UnHighLight">
                        <td>Bajas:</td>
                        <!--<td id="bajasTemp" style="text-align: right;"></td>-->
                        <td
                          id="bajasTotal"
                          colspan="2"
                          style="text-align: right"
                        ></td>
                      </tr>
                      <tr class="UnHighLight">
                        <td>Muertes:</td>
                        <!--<td id="muertesTemp" style="text-align: right;"></td>-->
                        <td
                          id="muertesTotal"
                          colspan="2"
                          style="text-align: right"
                        ></td>
                      </tr>
                      <!-- <tr class="UnHighLight">
                        <td>Ratio:</td>
                        <td id="ratioTemp" style="text-align: right"></td>
                        <td id="ratioTotal" style="text-align: right"></td>
                      </tr> -->
                      <!-- <tr>
                        <td colspan="3">
                          <div onclick="botonExpulsar();" class="boton">
                            <span>Expulsar</span>
                          </div>
                        </td>
                      </tr> -->
                    </tbody>
                  </table>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <div id="divOcultar" class="dialog" style="display: none">
      <div>
        Seguro que quieres ocultar <span id="atrOcultar"></span> para destapar
        un nuevo valor?
      </div>
      <br />

      <button onclick="academiaEquipoJs.ocultar(this);">Ocultar</button>
    </div>

    <div id="divExpular" class="dialog" style="display: none">
      <div>Quieres expulsar a <span id="nombreExpulsado"></span> ?</div>
      <br /><br />

      <button id="botonFinalExpular" onclick="academiaEquipoJs.expulsar(this);">
        Expular
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import * as $ from "jquery";
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";

import { API_URL } from "@/assets/js/utils";
import { documentLoad, helpers, detalleCriatura } from "@/assets/js/base";
import { error } from "@/assets/js/error";

import {
  setRazaImg,
  setElemImg,
  setNivel,
  getEdad,
  getApodo,
  setMutaImg,
  confirmacion,
  reloadTablas,
} from "@/assets/js/common";


import academiaStore from "@/store/academia";

export default Vue.extend({
  mounted() {
    documentLoad();

    academiaEquipoJs.mostrarAcademia();
    academiaEquipoJs.createCanvas();
    academiaEquipoJs.events();
  },
});

var academiaEquipoJs = {
  stage: null as any,
  i: 0,
  atributo: "",
  canvas: document.createElement("canvas"),
  createCanvas() {
    this.canvas.width = 100;
    this.canvas.height = 150;
    $("#aspectoDiv").append(this.canvas);
    $(this.canvas).attr("id", "aspecto");
    this.stage = new createjs.Stage(this.canvas);
  },
  async getBatallasAcademia() {
    const global = globalStore.global;
    const batallasAcademia = global.batallasAcademia;

    if (batallasAcademia) {
      this.selectBatallas();
      return;
    }

    var ths = this;

    const response = await axios.get(API_URL + "/getBatallasAcademia");
    const data = response.data;

    global.batallasAcademia = data;
    ths.selectBatallas();
  },
  selectBatallas() {
    const global = globalStore.global;
    const batallasAcademia = global.batallasAcademia;

    for (let i = 0; i < batallasAcademia.length; i++) {
      const batalla = batallasAcademia[i];
      const text = batalla.equipoLocal + " : " + batalla.equipoVisitante;
      $("<option>").val(i).text(text).appendTo("#selectBatallas");
    }
  },
  mostrarAcademia() {
    const setDest = this.setDest;

    const global = globalStore.global;
    const eqAcademia = global.equipoAcademia;

    const table = $("#tableAcademia tbody").get(0);
    $(table).html("");
    let rowCount = 0;

    $("#numCriaturasAcademia").text(" (" + eqAcademia.length + ") ");

    for (let i = 0; i < eqAcademia.length; i++) {
      const row = table.insertRow(rowCount);

      $(row).attr("i", i);
      $(row).attr("class", "UnHighLight");
      $(row).attr("onMouseOver", "HighLight(this)");
      $(row).attr("onMouseOut", "UnHighLight(this)");
      $(row).attr(
        "onclick",
        "Select(this), academiaEquipoJs.detalle(" + i + ")"
      );

      $(row).attr("ondblclick", "detalles()");

      var td1 = $("<td>");
      $(row).append(td1);
      var nombre = getApodo(eqAcademia[i]);
      td1.html("<div>" + nombre + "<div>");

      var td2 = $("<td>");
      $(row).append(td2);

      const razaDiv = $("<div>");
      td2.append(razaDiv);
      setRazaImg(razaDiv, eqAcademia[i].raza);

      const atributos = ["fu", "ma", "ag", "rf", "co", "df", "rc"];

      if (typeof eqAcademia[i].destapes !== "undefined") {
        const dest = JSON.parse(eqAcademia[i].destapes);

        const td3 = $("<td>");
        $(row).append(td3);
        setElemImg(td3[0], dest.ele);

        const td4 = $("<td>");
        $(row).append(td4);
        setMutaImg(td4[0], dest.mut);

        for (let j = 0; j < atributos.length; j++) {
          const td = $("<td>");
          const div = $("<div>");
          td.append(div);
          $(row).append(td);
          div.html(setDest(dest[atributos[j]]));
        }
      } else {
        const td3 = $("<td>");
        $(row).append(td3);

        const td4 = $("<td>");
        $(row).append(td4);

        for (let j = 0; j < atributos.length; j++) {
          const td = $("<td>");
          const div = $("<div>");
          td.append(div);
          $(row).append(td);
          div.html("-");
        }
      }

      const td12 = $("<td>");
      $(row).append(td12);
      const expDiv = $("<div>");
      td12.append(expDiv);
      setNivel(expDiv, eqAcademia[i].exp);

      const td13 = $("<td>");
      $(row).append(td13);
      td13.html(getEdad(eqAcademia[i].edad));
    }

    reloadTablas();
    helpers();
  },
  detalle(i) {
    var ths = this;
    const global = globalStore.global;

    global.criatura = global.equipoAcademia[i];

    detalleCriatura(global.criatura, ths.stage, "#contenidosAcademia");

    var observables = $("tbody .observable");
    for (let i = 0; i < observables.length; i++) {
      var div = $(observables[i]);
      var $tr = $(div.closest("tr"));
      var $tdAttr = $($tr.find("td")[1]);

      div.removeClass("observar");
      if ($tdAttr.text().search("-") === -1) {
        div.addClass("observar");

        div.addClass("help");
        div.html("<span>ocultar valor</span>");

        (function (div, id) {
          div.off(".observe");
          div.on("click.observe", function () {
            ths.atributo = id;
            ths.ocultarValor();
          });
        })(div, $tdAttr.attr("id"));
      }
    }

    helpers();

    $("#detalleCriatura").css("display", "inherit");
    if ($("#detalleCriatura").height() === 0) {
      var alto = (200 / $("#bloque").parent().height()) * 100;
      var alto2 = (200 / ($("#bloque").parent().height() - 60)) * 100;
      $("#bloque").height(100 - alto2 + "%");
      $("#detalleCriatura").height(alto + "%");
    }
  },
  ocultarValor() {
    const global = globalStore.global;
    const equipoAcademia = global.equipoAcademia;

    var nombre = equipoAcademia[this.i].nombre;
    $("#atrOcultar").text(this.atributo.toUpperCase());

    $("#divOcultar").dialog({
      resizable: false,
      closeOnEscape: false,
      height: 150,
      width: 300,
      title: nombre,
      modal: true,
      draggable: true,
      close() {
        $(this).dialog("destroy");
      },
    });
  },
  async ocultar(elem) {
    const global = globalStore.global;
    const eqAcademia = global.equipoAcademia;

    $(elem).closest(".dialog").dialog("close");
    const id = eqAcademia[this.i].id;

    const response = await axios.post("ocultar", { id, atr: this.atributo });
    const data = response.data;

    if (data) {
      error(data);
      return;
    }

    eqAcademia[this.i][this.atributo] = 0;
    academiaStore.pestanaAcademia("academiaEquipo");
  },
  setDest(i) {
    if (i <= 0) i = "-";
    return i;
  },
  botonExpulsar() {
    const global = globalStore.global;
    const eqAcademia = global.equipoAcademia;

    var nombre = eqAcademia[this.i].nombre;
    $("#nombreExpulsado").text(nombre);

    $("#divExpular").dialog({
      resizable: false,
      closeOnEscape: false,
      height: 150,
      width: 300,
      title: nombre,
      modal: true,
      draggable: true,
      close() {
        $(this).dialog("destroy");
      },
    });
  },
  async expulsar(elem) {
    const global = globalStore.global;
    const eqAcademia = global.equipoAcademia;

    $(elem).closest(".dialog").dialog("close");

    const response = await axios.post("expulsar", {
      id: eqAcademia[this.i].id,
    });
    const data = response.data;

    if (data) {
      error(data);
      return;
    }

    confirmacion("criatura expulsada");

    global.equipoAcademia = "";

    $("#divExpulsar").dialog("close");
    academiaStore.pestanaAcademia("academiaEquipo");
  },
  events() {
    var ths = this;

    $("#apodoDetalles").focus(function () {
      if ($("#apodoDetalles").hasClass("sinApodo")) {
        $("#apodoDetalles").val("");
      } else {
        $("#apodoDetalles").val(
          $("#apodoDetalles").val().split('" ')[1].split(' "')[0]
        );
      }
    });

    $("#apodoDetalles").blur(function () {
      const global = globalStore.global;
      const eqAcademia = global.equipoAcademia;

      if ($("#apodoDetalles").val() !== eqAcademia[ths.i].apodo) {
        axios.post("asignarApodo", {
          id: eqAcademia[ths.i].id,
          apodo: $("#apodoDetalles").val(),
        });
      }

      eqAcademia[ths.i].apodo = $("#apodoDetalles").val();
      if ($("#apodoDetalles").val() !== "") {
        $("#apodoDetalles").val('" ' + $("#apodoDetalles").val() + ' "');
        $("#academia_" + ths.i)
          .find(".apodo")
          .text($("#apodoDetalles").val());
      } else {
        $("#academia_" + ths.i)
          .find(".apodo")
          .text("");
      }
    });
    $("#botonFinalExpular").keydown(function (e) {
      if (e.keyCode === 13) {
        return false;
      }
    });
  },
};
</script>