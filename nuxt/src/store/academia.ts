import * as $ from 'jquery';
import * as Hammer from 'hammerjs';
import Vue from "@/libraries/vue";
import axios from '@/libraries/axios';

import { cargar } from "@/assets/js/ajax";

import {
  setRazaImg,
  setElemImg,
  setNivel,
  getEdad,
  setMutaImg,
  confirmacion
} from "@/assets/js/common";

import { API_URL } from '@/assets/js/utils';
import { detalleCriatura } from "@/assets/js/base";
import { error } from "@/assets/js/error";



export default new Vue({
  data() {
    return {
      stage: null as any,
      atributo: "",
      i: 0
    }
  },
  computed: {
    global: () => globalStore.global,
    canvas(): any {
      return document.createElement('canvas')
    },
    eqAcademia(): any {
      const global = this.global;
      return global.equipoAcademia
    },
    batallasAcademia(): any {
      const global = this.global;
      return global.batallasAcademia
    }
  },
  created() {
    this.mostrarAcademia();
    this.createCanvas();
    this.events();
  },
  methods: {
    createCanvas() {
      const canvas = this.canvas;

      canvas.width = 80;
      canvas.height = 120;
      $("#aspectoDiv").append(canvas);
      $(canvas).attr("id", "aspecto");
      this.stage = new createjs.Stage(canvas);
    },
    async getBatallasAcademia() {
      if (!this.batallasAcademia) {
        const response = await axios.get(API_URL + "/getBatallasAcademia");
        const batallasAcademiaJSON = response && response.data;
        if (!batallasAcademiaJSON) return;
        this.batallasAcademia = JSON.parse(batallasAcademiaJSON);
      }

      this.selectBatallas();
    },
    selectBatallas() {
      for (var i = 0; i < this.batallasAcademia.length; i++) {
        $('<option>').val(i).text(this.batallasAcademia[i].equipoLocal + " : " + this.batallasAcademia[i].equipoVisitante).appendTo('#selectBatallas');
      }
    },
    mostrarAcademia() {
      const eqAcademia = this.eqAcademia;
      const setDest = this.setDest

      var table = $("#tableAcademia tbody").get(0);
      $(table).html("");
      var rowCount = 0;

      $("#numCriaturasAcademia").text(" (" + eqAcademia.length + ") ");

      for (var i = 0; i < eqAcademia.length; i++) {

        var row = table.insertRow(rowCount);

        $(row).attr("id", this.eqAcademia[i].id);
        $(row).attr("class", "UnHighLight");
        $(row).attr("onclick", 'academiaEquipoJs.detalle(' + i + ')');

        var td0 = $("<td>");
        $(row).append(td0);
        td0.html(eqAcademia[i].nombre);

        var td1 = $("<td>");
        $(row).append(td1);
        setRazaImg(td1[0], eqAcademia[i].raza);

        var atributos = ["fu", "ma", "ag", "rf", "co", "df", "rc"];

        var td2 = $("<td>");
        $(row).append(td2);

        var td3 = $("<td>");
        $(row).append(td3);

        var td4 = $("<td>");
        $(row).append(td4);

        var destapes = 0;
        if (typeof this.eqAcademia[i].destapes !== 'undefined') {
          try {
            var dest = JSON.parse(eqAcademia[i].destapes);
          } catch (e) {
            error(eqAcademia[i].destapes);
            return;
          }

          setElemImg(td2[0], dest.ele);
          setMutaImg(td3[0], dest.mut);

          for (var j = 0; j < atributos.length; j++) {
            var destape = setDest(dest[atributos[j]]);
            if (destape !== "-") {
              destapes++;
            }
          }
        }
        td4.text(destapes);

        var td5 = $("<td>");
        $(row).append(td5);
        setNivel(td5[0], eqAcademia[i].exp);

        var td6 = $("<td>");
        $(row).append(td6);
        td6.html(getEdad(eqAcademia[i].edad));
      }
    },
    detalle(i) {
      const ths = this;
      const global = globalStore.global;

      this.i = i;
      $(".alturaDetalle").removeClass("alturaDetalle");

      $(".none").removeClass("none");
      global.criatura = this.eqAcademia[i];
      detalleCriatura(global.criatura, this.stage);
      $("#" + global.criatura.id).append($("#detalleCriatura"));
      $("#" + global.criatura.id + " > td").addClass("none");
      $("#detalleCriatura > div").addClass("alturaDetalle");

      var observables = $("tbody .observable");
      for (var j = 0; j < observables.length; j++) {
        var div = $(observables[j]);
        var $tr = $(div.closest("tr"));
        var $tdAttr = $($tr.find("td")[1]);

        div.removeClass("observar");
        if ($tdAttr.text().search("-") === -1) {
          div.addClass("observar");

          (function (div, id) {
            div.off(".observe");
            div.on("click.observe", function () {
              ths.atributo = id;
              ths.ocultarValor();
            });
          })(div, $tdAttr.attr("id"));
        }
      }
    },
    ocultarValor() {
      var nombre = this.eqAcademia[this.i].nombre;
      $("#atrOcultar").text(this.atributo.toUpperCase());

      $('#divOcultar').dialog({
        resizable: false,
        closeOnEscape: false,
        height: 150,
        width: 300,
        title: nombre,
        modal: true,
        draggable: true,
        close() {
          $(this).dialog("destroy");
        }
      });
    },
    async ocultar(elem) {
      const eqAcademia = this.eqAcademia;
      const i = this.i;

      $(elem).closest('.dialog').dialog('close');
      var id = eqAcademia[i].id;

      const response = await axios.post(API_URL + "/ocultar", {
        id,
        atr: this.atributo
      });

      const err = response && response.data;
      if (err) error(response);

      this.eqAcademia[this.i][this.atributo] = 0;
    },
    setDest(i) {
      if (i <= 0) i = "-";
      return i;
    },
    botonExpulsar() {
      const eqAcademia = this.eqAcademia;
      const i = this.i;

      var nombre = eqAcademia[i].nombre;
      $("#nombreExpulsado").text(nombre);

      $('#divExpular').dialog({
        resizable: false,
        closeOnEscape: false,
        height: 150,
        width: 300,
        title: nombre,
        modal: true,
        draggable: true,
        close() {
          $(this).dialog("destroy");
        }
      });
    },
    async expulsar(elem) {
      const global = globalStore.global;
      const eqAcademia = this.eqAcademia;
      const i = this.i;

      $(elem).closest(".dialog").dialog('close');

      const response = await axios.post(API_URL + "/expulsar", {
        id: eqAcademia[i].id
      });
      const data = response && response.data;

      if (data) {
        error(data);
      } else {
        confirmacion("criatura expulsada");
      }

      $('#divExpulsar').dialog('close');
      global.equipoAcademia = "";
      // this.pestanaAcademia('academiaEquipo');
    },
    events() {
      //        var ths = this;
      $('#botonFinalExpular').keydown(function (e) {
        if (e.keyCode === 13) {
          return false;
        }
      });
      //        Hammer($("#detalleCriatura")).on("tap", function () {
      //
      //            var atributos = ["fu", "ma", "ag", "rf", "co", "df", "rc"];
      //            var menu = $("#divOcultables").html("");
      //            var div = $("<div>");
      //
      //            if (typeof global.criatura.destapes !== 'undefined') {
      //                var dest = JSON.parse(global.criatura.destapes);
      //
      //                for (var j = 0; j < atributos.length; j++) {
      //                    div = $("<div>");
      //                    div.append(setDest(dest[atributos[j]]));
      //                    menu.append(div);
      //                }
      //            } else {
      //                menu.append("no hay atributos para destapar");
      //            }
      //
      //            var nombre = global.criatura.nombre;
      //            $('#divOcultables').dialog({
      //                resizable: false,
      //                closeOnEscape: false,
      //                height: 150,
      //                width: 300,
      //                title: nombre,
      //                modal: true,
      //                draggable: true,
      ////                close() {
      ////                    $(ths).dialog("destroy");
      ////                }
      //            });
      //        });
    },
    pestanaAcademia(pest: string): void {
      cargar(pest, "#contenidosAcademia");
      $(".tituloPestana").removeClass("pestanaSelected");
      $("#" + pest).addClass("pestanaSelected");
    }
  }
})

$("#detalleCriatura").css("bottom", -$("#detalleCriatura").height());
Hammer($("#detalleCriatura")).on("click", function () {
  $("#detalleCriatura").removeClass("swipBottom");
});
