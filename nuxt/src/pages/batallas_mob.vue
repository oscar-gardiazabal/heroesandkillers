
<template>
  <div>
    <div id="gameArea" class="profundidad">
      <div style="height: 100%">
        <div id="container"></div>
        <div id="reproduccion">
          <div id="rReplay" style="margin-right: 12px"></div>
          <div id="rMBack"></div>
          <div id="rPause"></div>
          <div id="rPlay"></div>
          <div id="rMPlay" style="margin-right: 12px"></div>
          <div id="r1Play"></div>
        </div>

        <v-btn
          plain
          id="botonDatosBatalla"
          class="boton"
          @click="datosBatallaModel = true"
        >
          Datos Batalla
        </v-btn>

        <div id="loaderBatalla"></div>
      </div>
    </div>

    <v-dialog
      v-model="datosBatallaModel"
      id="datosBatalla"
      style="height: 100%; width: 230px; padding: 10px"
    >
      <v-card>
        <div id="resultadosBatalla" class="tabla">
          <div class="subtitulo">
            <table class="thead" style="width: 100%">
              <tbody>
                <tr>
                  <th>
                    <!--<img style="width: 35%" src="../img/escudo.png"/>-->
                    <p id="equipoLocal">
                      {{ usuarioLoc && usuarioLoc.username }}
                    </p>
                  </th>
                  <th>
                    <p id="resultado">{{ batalla && batalla.resultado }}</p>
                  </th>
                  <th>
                    <!--<img style="width: 35%" src="../img/escudo.png"/>-->
                    <p id="equipoVisitante">
                      {{ usuarioVis && usuarioVis.username }}
                    </p>
                  </th>
                </tr>
              </tbody>
            </table>
          </div>
          <div>
            <table class="tbody" style="width: 100%; table-layout: fixed">
              <tbody id="muertes">
                <tr v-for="(muerte, index) in muertes" :key="index">
                  <td class="muerte" style="text-align: right">
                    {{ criaturaNombre(muerte.split(":")[0]) }}
                  </td>
                  <td style="width: 15px">
                    <img src="@/assets/img/iconos/espada.png" />
                  </td>
                  <td class="muerte" style="text-align: left">
                    {{ criaturaNombre(muerte.split(":")[1]) }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </v-card>
    </v-dialog>
  </div>
</template>


<script lang="ts">
import * as $ from "jquery";
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import swal from "@/libraries/sweetalert";

import { API_URL, timeout } from "@/assets/js/utils";
import { documentLoad } from "@/assets/js/base";
import { loadImagenes } from "@/assets/js/common";
import { getEquipoAcademia } from "@/assets/js/ajax";
import { IAsprite, IAfin } from "@/assets/js/batalla/IAsprite";

import { campoBatallaX, campoBatallaY } from "@/assets/js/crearBatallas";

import store from "@/store";

import { Usuario } from "../../../api/src/models/usuario";
import { Batalla } from "../../../api/src/models/batalla";

declare global {
  interface Window {
    spriteJson: any;
  }
}

const Ticker = createjs.Ticker;

var spriteArray: any[] = [];

export default Vue.extend({
  name: "Batallas",
  data() {
    const data = {
      datosBatallaModel: false,
      visorBatallasIniciado: false,
      frame: 0,
      framerate: 1,
      loadBatalla: null as any,
      grupos: {} as any,
      selected: null as any,
    };
    return data as typeof data & {
      batalla?: Batalla;
      usuarioLoc?: Usuario;
      usuarioVis?: Usuario;
      equipo1?: any[];
      equipo2?: any[];
    };
  },
  computed: {
    global: () => globalStore.global,
    perfil(): any {
      const global = this.global;
      return global.perfil;
    },
    stage(): any {
      const canvas = this.$refs.canvas;
      const stage = new createjs.Stage(canvas);
      stage.enableMouseOver();
      return stage;
    },
    oval(): any {
      const newOval = new createjs.Shape();
      newOval.graphics
        .beginStroke("black")
        .beginFill("yellow")
        .drawEllipse(-21, 10, 45, 20);
      newOval.name = "oval";
      return newOval;
    },
    criaturas(): any | undefined {
      const equipo1 = this.equipo1;
      const equipo2 = this.equipo2;

      if (!equipo1 || !equipo2) return;

      const criaturas: any = {};

      for (const criatura of equipo1) {
        criaturas[criatura.id] = criatura;
      }
      for (const criatura of equipo2) {
        criaturas[criatura.id] = criatura;
      }

      return criaturas;
    },
    res(): any | undefined {
      const batalla = this.batalla;
      if (!batalla) return;
      return JSON.parse(batalla.res);
    },
    muertes(): any[] {
      const res = this.res;
      if (!res) return [];
      return res.muertes.split(",");
    },
  },
  asyncComputed: {
    async batalla(): Promise<Batalla | undefined> {
      const global = globalStore.global;
      if (!global) return;

      const calDiv = global.calendarioDivision;
      if (!calDiv) return;

      const perfilId = global.perfil.id;
      const batallasPerfil = calDiv.filter((c) => {
        return c.eqLocId == perfilId || c.eqVisId == perfilId;
      });

      let batCalc = batallasPerfil.filter((c) => c.calculos > 0);

      if (!batCalc || !batCalc.length || !batCalc[0].length) {
        const lastBatalla = batallasPerfil.reduce(function (a, b) {
          return a.fecha > b.fecha ? a : b;
        });

        const response = await axios.get(
          API_URL + "/batallas/calcular/" + lastBatalla.id
        );
        return response.data;
      }

      const batalla = batCalc[0];

      // batallaINFO = batalla;
      // cargar("batallas");
      return batalla;
    },
    async usuarioLoc(): Promise<Usuario | undefined> {
      const batalla = this.batalla;
      if (!batalla) return;

      const response = await axios.get(
        API_URL + "/usuarios/" + batalla.eqLocId
      );
      return response.data;
    },
    async usuarioVis(): Promise<Usuario | undefined> {
      const batalla = this.batalla;
      if (!batalla) return;

      const response = await axios.get(
        API_URL + "/usuarios/" + batalla.eqVisId
      );
      return response.data;
    },
    async equipo1(): Promise<any[] | undefined> {
      const batalla = this.batalla;
      if (!batalla) return;

      if (batalla.alinLoc) {
        return JSON.parse(batalla.alinLoc);
      }

      const eqId = batalla.eqLocId;
      const response = await axios.get(API_URL + "/usuarios/alin/" + eqId);
      return response.data;
    },
    async equipo2(): Promise<any[] | undefined> {
      const batalla = this.batalla;
      if (!batalla) return;

      if (batalla.alinVis) {
        return JSON.parse(batalla.alinVis);
      }

      const eqId = batalla.eqVisId;
      const response = await axios.get(API_URL + "/usuarios/alin/" + eqId);
      return response.data;
    },
  },
  watch: {
    batalla: {
      immediate: true,
      handler(batalla) {
        if (batalla) {
          this.reproduccionEvents();
        }
      },
    },
  },
  mounted() {
    documentLoad();
  },
  methods: {
    mostrarDatos() {
      const res = this.res;
      const muertes = this.muertes;

      $("#datosBatalla .cuerpo").css("display", "none");
      $("#resultadosBatalla").css("display", "inherit");

      // $("#equipoLocal > p").text(batalla.eqLocName);
      // $("#equipoVisitante > p").text(batalla.eqVisName);

      $("#resultado > p").text(res.resultado);

      var table = $("#muertes");
      table.html("");

      for (var i = 0; i < muertes.length - 1; i++) {
        var tr = $("<tr>");
        table.append(tr);
        tr.addClass("UnHighLight");
        var muerte = muertes[i].split(":");

        var td1 = $("<td>");
        tr.append(td1);
        td1.css({
          "text-align": "right",
          width: "auto",
          "text-overflow": "ellipsis",
        });
        var asesino = this.getCriaturaAlineacion(muerte[0]).nombre;
        td1.html(asesino);

        var td2 = $("<td>");
        tr.append(td2);
        td2.css({
          width: "20px",
          "text-align": "center",
        });
        td2.html("<img src='" + org + "img/iconos/espada.png'/>");

        var td3 = $("<td>");
        tr.append(td3);
        td3.css({
          "text-align": "left",
          width: "auto",
          "text-overflow": "ellipsis",
        });
        var victima = this.getCriaturaAlineacion(muerte[1]).nombre;
        td3.html(victima);
      }
    },
    getCriaturaAlineacion(id) {
      const batalla = this.batalla;

      if (!batalla) {
        swal("getCriaturaAlineacion !batalla");
        return;
      }

      var alineacion = JSON.parse(batalla.alinLoc);
      for (var i = 0; i < alineacion.length; i++) {
        if (alineacion[i].id == id) {
          //==
          return alineacion[i];
        }
      }

      alineacion = JSON.parse(batalla.alinVis);
      for (var i = 0; i < alineacion.length; i++) {
        if (alineacion[i].id == id) {
          //==
          return alineacion[i];
        }
      }
    },
    centrarGameArea() {
      var canvas = document.createElement("canvas");
      canvas.width = campoBatallaX;
      canvas.height = campoBatallaY;

      $("#container").append(canvas);
      this.ordenarGameArea();
    },
    ordenarGameArea() {
      const moveGameArea = this.moveGameArea;

      var gameCanvas = $("#container > canvas");
      var gameArea = $("#gameArea > div");
      var borde = parseInt(gameCanvas.css("border-width").slice("px"));
      var bordes = borde * 2;

      var marginLeft = (gameArea.width() - bordes - gameCanvas.width()) / 2;
      var marginTop = (gameArea.height() - bordes - gameCanvas.height()) / 2;
      gameCanvas.css("left", marginLeft + "px");
      gameCanvas.css("top", marginTop + "px");

      var dragX = false;
      var dragY = false;

      if (gameCanvas.width() > gameArea.width() - bordes) {
        dragX = true;
      }
      if (gameCanvas.height() > gameArea.height() - bordes) {
        dragY = true;
      }

      if (dragX && dragY === false) {
        gameCanvas.draggable({
          axis: "x",
          drag(event, ui) {
            gameArea.css("background-position-x", event.pageX);
          },
        });
      } else if (dragY && dragX === false) {
        gameCanvas.draggable({
          axis: "y",
          drag(event, ui) {
            gameArea.css("background-position-y", event.pageY);
          },
        });
      } else if (dragY && dragX) {
        gameCanvas.draggable({
          axis: "disabled",
          drag(event, ui) {
            gameArea.css("background-position-x", event.pageX);
            gameArea.css("background-position-y", event.pageY);
          },
        });
      }

      gameCanvas.draggable({
        stop() {
          var left = gameCanvas.css("left").split("px")[0];
          var top = gameCanvas.css("top").split("px")[0];
          var cambio;

          if (left > 0 && left > marginLeft) {
            if (marginLeft > 0) {
              cambio = left;
            } else {
              cambio = 0;
            }
            moveGameArea(gameCanvas, left, cambio, "left");
          }
          if (top > 0 && top > marginTop) {
            if (marginTop > 0) {
              cambio = marginTop;
            } else {
              cambio = 0;
            }
            moveGameArea(gameCanvas, top, cambio, "top");
          }

          var marginLeft2 =
            gameArea.width() - bordes - gameCanvas.width() - marginLeft;
          var left2 = gameArea.width() - bordes - gameCanvas.width();

          if (left < left2 && left < marginLeft2) {
            if (marginLeft2 < left2) {
              cambio = marginLeft;
            } else {
              cambio = left2;
            }
            moveGameArea(gameCanvas, left, cambio, "left");
          }
          var marginTop2 =
            gameArea.height() - bordes - gameCanvas.height() - marginTop;
          var top2 = gameArea.height() - bordes - gameCanvas.height();

          if (top < top2 && top < marginTop2) {
            if (marginTop2 < top2) {
              cambio = marginTop2;
            } else {
              cambio = top2;
            }
            moveGameArea(gameCanvas, top, cambio, "top");
          }
        },
      });
    },
    moveGameArea(gameCanvas, margenActual, cambio, margen) {
      var dif = (margenActual - cambio) / 5;
      var time = 5;
      var timeOut = setInterval(function () {
        gameCanvas.css(
          margen,
          gameCanvas.css(margen).split("px")[0] - dif + "px"
        );

        if (margen === "top") {
          var y = parseInt(
            $("#gameArea div").css("background-position-y").split("px")
          );
          $("#gameArea > div").css("background-position-y", y - dif);
        } else if (margen === "left") {
          var x = parseInt(
            $("#gameArea div").css("background-position-x").split("px")
          );
          $("#gameArea > div").css("background-position-x", x - dif);
        }

        time--;
        if (time === 0) {
          clearInterval(timeOut);
        }
      }, 50);
    },
    async comprobarTipo(tipo) {
      if (tipo == "academia") {
        await getEquipoAcademia();
      }
    },
    async verBatalla(): Promise<boolean> {
      let batalla = this.batalla;
      const equipo1 = this.equipo1;
      const equipo2 = this.equipo2;
      const criaturas = this.criaturas;

      if (!batalla) {
        swal("verBatalla !batalla");
        throw "verBatalla !batalla";
      }
      if (!equipo1 || !equipo2) {
        swal("!equipo1 || !equipo2");
        throw "!equipo1 || !equipo2";
      }

      await loaderBatalla.start();

      this.comprobarTipo(batalla.tipo);

      document.body.style.cursor = "wait";

      // this.loadBatalla = JSON.parse(
      //   LZW.decompress(JSON.parse(JSON.parse(batalla.res).batalla))
      // );
      this.loadBatalla = JSON.parse(batalla.res).batalla;

      // if (batalla.eqLocId === perfil.id) {
      //   setCriaturasBatallaJuvPropio(equipo1);
      //   setCriaturasBatallaJuv(equipo2);
      // } else if (batalla.eqVisId === perfil.id) {
      //   setCriaturasBatallaJuv(equipo1);
      //   setCriaturasBatallaJuvPropio(equipo2);
      // } else {
      //   setCriaturasBatallaJuv(equipo1);
      //   setCriaturasBatallaJuv(equipo2);
      // }

      var imagenes: any[] = [];
      var equipos = [...equipo1, ...equipo2];

      const promises: any[] = [];

      for (var i = 0; i < equipos.length; i++) {
        var id = equipos[i].id;
        var raza = criaturas[id].raza;
        if (raza === "duende") raza = "goblin";
        var clase = criaturas[id].clase;

        //TODO: Guardar siempre como clase, no como "especial"?
        if ("especial" == clase) {
          if (raza == "goblin") {
            clase = "healer";
          } else if (raza == "humano") {
            clase = "shinobi";
          } else if (raza == "muerto") {
            clase = "paladin";
          }
        }

        (window as any).spriteJson = (window as any).spriteJson || {};

        promises.push(
          new Promise((resolve, reject) => {
            $.ajax({
              url: org + "img/sprites/" + raza + clase + ".js",
              async: false,
              dataType: "script",
              // timeout: 5000,
              error() {
                console.log("sprite error " + raza + clase);
                resolve("");
              },
              success() {
                console.log("sprite success " + raza + clase);
                resolve("");
              },
            });
          })
        );

        var src = org + "img/sprites/" + raza + clase + ".png";
        imagenes[imagenes.length] = src;
      }

      // promises.push(loadImagenes(imagenes));
      loadImagenes(imagenes);

      console.log("verBatalla promises", promises);
      await Promise.all(promises);
      await timeout(1);
      console.log("verBatalla promises done");

      this.crearCapas(equipo1, 1);
      this.crearCapas(equipo2, 2);

      this.runBatalla();
      document.body.style.cursor = "default";

      return true;
    },
    mostrarRects() {
      // var grupos = this.grupos;
      // var ids = this.ids;
      // for (var i = 0; i < ids.length; i++) {
      //   grupos[ids[i]].getChildByName("subgrupo").visible = true;
      // }
    },
    tick() {
      // console.log("tick");

      const stage = this.stage;
      const loadBatalla = this.loadBatalla;
      const grupos = this.grupos;
      const criaturas = this.criaturas;

      if (-1 == this.frame) {
        this.frame = 0;
        Ticker.setPaused(true);
      } else if (this.frame < loadBatalla.length) {
        var criaturasBatalla = loadBatalla[this.frame];
        for (let i = 0; i < criaturasBatalla.length; i++) {
          IAsprite(criaturasBatalla[i], grupos, criaturas, stage);
        }
        stage.update();
        this.frame += this.framerate;
      } else if (this.frame >= loadBatalla.length) {
        var lastframe = loadBatalla.length - 1;
        var criaturasBatalla = loadBatalla[lastframe];
        for (let i = 0; i < criaturasBatalla.length; i++) {
          IAfin(criaturasBatalla[i], grupos, criaturas, stage);
        }
        stage.update();
      }
    },
    runBatalla() {
      loaderBatalla.stop();
      Ticker.removeEventListener("tick", this.tick);
      Ticker.addEventListener("tick", this.tick);
      Ticker.setFPS(22);
    },
    // contraer: function () {
    //   $("#estadisticas").css("display", "none");
    // },
    expandir(id, equipo) {
      $(".cuerpo").css("display", "none");
      $("#estadisticas").css("display", "inherit");
      this.mostrarStats(id, equipo);
    },
    mostrarStats(id, equipo) {
      // const batalla = this.batalla;
      const criaturas = this.criaturas;

      var div = $("#estadisticas .stats").html("");

      // if (equipo == 1) {
      //   div.append("equipo: " + batalla.eqLocName);
      // } else {
      //   div.append("equipo: " + batalla.eqVisName);
      // }

      const criatura = criaturas[id];
      this.selected = criatura;
      //console.log(criatura);

      div.append("<div>nombre: " + criatura.nombre);
      div.append("<div>actitud: " + criatura.actitud);
      div.append("<hr>");

      div.append("<div>fuerza: " + criatura.fuerza);
      div.append("<div>magia: " + criatura.magia);
      div.append("<div>agilidad: " + criatura.agilidad);
      div.append("<div>reflejos: " + criatura.reflejos);
      div.append("<div>constitucion: " + criatura.constitucion);
      div.append("<div>defensa: " + criatura.defensa);
      div.append("<div>reaccion: " + criatura.reaccion);
      div.append("<hr>");

      div.append("<div>raza: " + criatura.raza);
      div.append("<div>clase: " + criatura.clase);

      var efecto = criatura.efecto;
      if (!efecto) {
        efecto = "-";
      }
      div.append("<div>efecto: " + efecto);

      var elemento = criatura.elemento;
      if (!elemento) {
        elemento = "-";
      }
      div.append("<div>elemento: " + elemento);

      div.append("<hr>");

      div.append("<div>mayor regeneración: " + criatura.curaMax);
      div.append("<div>mayor golpe: " + criatura.golpeMax);
      div.append("<div>muertes: " + criatura.muertes);

      //loadCanvasAspecto(criatura, new createjs.Stage($("#aspecto")));
    },
    infoBatalla() {
      const mostrarDatos = this.mostrarDatos;
      const ordenarGameArea = this.ordenarGameArea;

      $("#gameArea").toggleClass("grid_12");
      $("#gameArea").toggleClass("grid_8");

      mostrarDatos();
      setTimeout(function () {
        ordenarGameArea();
      }, 500);
    },
    activar(icono) {
      $("#reproduccion div").removeClass("activo");
      $("#reproduccion div").css("background-position-y", 0);

      $("#reproduccion #" + icono).addClass("activo");
      $("#reproduccion #" + icono).css("background-position-y", "-50px");
    },
    rBotones() {
      if (!this.visorBatallasIniciado) {
        this.frame = 0;
        this.verBatalla();
        this.visorBatallasIniciado = true;
      } else {
        Ticker.setPaused(false);
        Ticker.setFPS(22);
      }
    },
    reproduccionEvents() {
      $("#reproduccion div").mouseover(function () {
        $(this).css("background-position-y", "-25px");

        $(this).mouseout(function () {
          if (!$(this).hasClass("activo")) {
            $(this).css("background-position-y", "0");
          } else {
            $(this).css("background-position-y", "-50px");
          }
        });
      });
    },
    play() {
      this.activar("rPlay");
      // this.framerainiciadote = 1;
      this.rBotones();
      //Ticker.setFPS(22);
    },
    replay() {
      this.activar("rPlay");
      this.rBotones();
      this.mostrarRects();
      this.framerate = 1;
      this.frame = 0;
    },
    pause() {
      this.activar("rPause");
      this.rBotones();
      Ticker.setPaused(true);
    },
    mplay() {
      this.activar("rMPlay");
      this.rBotones();
      this.framerate = 1;
      Ticker.setFPS(44);
    },
    mback() {
      if (this.frame >= this.loadBatalla.length) {
        this.frame = this.loadBatalla.length - 2;
      }
      this.activar("rMBack");
      this.rBotones();
      this.framerate = -1;
      Ticker.setFPS(44);
    },
    play1() {
      if (this.frame < this.loadBatalla.length - 1) {
        this.activar("rPause");
        // this.rBotones();
        this.frame++;
        this.tick();
      }
    },
    crearCapas(criaturasCapa, equipoCapa) {
      const stage = this.stage;
      const criaturas = this.criaturas;
      const oval = this.oval;
      const expandir = this.expandir;
      const grupos = this.grupos;

      var redFilter = new createjs.ColorFilter(1, 0.5, 0.5, 1);

      // this.click = false;
      var src;

      // var canvas =
      //   document &&
      //   document.getElementById("container").getElementsByTagName("canvas")[0];
      // var stage = new createjs.Stage(canvas);

      stage.enableMouseOver();

      $(document).mouseup(function (e) {
        var container = $("#gameArea");
        if (container.has(e.target).length === 0) {
          oval.visible = false;
          $(".cuerpo").css("display", "none");
          $("#resultadosBatalla").css("display", "inherit");
        }
      });

      var image = new Image();
      var i, id, raza, clase;

      for (i = 0; i < criaturasCapa.length; i++) {
        id = criaturasCapa[i].id;

        if (typeof criaturasCapa[i].equipo != "undefined") {
          equipoCapa = criaturasCapa[i].equipo;
        }

        raza = criaturas[id].raza;
        clase = criaturas[id].clase;
        var raza_clase = razaClase(raza, clase); //use for repair

        image = new Image();
        src = org + "img/sprites/" + raza_clase + ".png";
        image.src = src;

        var grupo = new createjs.Container();
        grupo.name = "grupo";

        var Animaciones = {
          images: [image],
          frames: [],
          animations: {},
        };

        const claseSprite = window.spriteJson[raza_clase];
        if (!claseSprite)
          throw (
            "!claseSprite " +
            raza_clase +
            " in " +
            Object.keys(window.spriteJson).toString()
          );
        Animaciones.frames = claseSprite.frames;

        var acciones = ["para", "move", "golp", "espe", "muer"];
        var direcciones = [
          "AbaDer",
          "AbaIzq",
          "Der",
          "Izq",
          "Arr",
          "Aba",
          "ArrDer",
          "ArrIzq",
        ];

        for (var j = 0; j < acciones.length; j++) {
          for (var k = 0; k < direcciones.length; k++) {
            Animaciones.animations[acciones[j] + direcciones[k]] = Sprite(
              window.spriteJson[raza_clase],
              acciones[j],
              direcciones[k]
            );
          }
        }

        var sprite = new createjs.SpriteSheet(Animaciones);
        var animation = new createjs.BitmapAnimation(sprite);
        spriteArray.push(animation);

        if (equipoCapa == 2) {
          sprite.createFilter("red", [redFilter]);
          animation.applyFilter("red");
        }

        animation.name = "sprite";
        animation.currentFrame = 0;
        animation.gotoAndPlay("moveDer");
        animation.cursor = "pointer";
        grupo.addChild(animation);

        eventListener(id, equipoCapa);

        var subgrupo = new createjs.Container();
        subgrupo.name = "subgrupo";

        var rect = new createjs.Shape();
        rect.name = "rect";
        subgrupo.addChild(rect);

        var contorno = new createjs.Shape();
        contorno.graphics.beginStroke("black").drawRect(-25, -50, 50, 6);
        subgrupo.addChild(contorno);

        for (var q = 1; q < criaturasCapa[i].vida / 50; q++) {
          var linea = new createjs.Shape();
          linea.graphics
            .beginStroke("rgba(0,0,0,0.3)")
            .drawRect(-25 + q * ((50 / criaturasCapa[i].vida) * 50), -50, 1, 5);
          subgrupo.addChild(linea);
        }

        grupo.addChild(subgrupo);
        stage.addChild(grupo);

        var capa = criaturasCapa[i];
        grupos[capa.id] = grupo;
      }

      function Sprite(json, accion, direccion) {
        //console.log("Sprite() " + json);

        var serie = {
          AbaIzq: "0",
          Aba: "45",
          AbaDer: "90",
          Der: "135",
          ArrDer: "180",
          Arr: "225",
          ArrIzq: "270",
          Izq: "315",
        };

        var sprite: any[] = [];

        var inicio = "00";
        var termino = "00";

        if (accion === "move") {
          inicio = "00";
          termino = "07";
        }
        if (accion === "muer") {
          inicio = "36";
          termino = "40";

          sprite[0] = json.animations[serie[direccion] + "/c" + inicio][0];
          sprite[1] = json.animations[serie[direccion] + "/c" + termino][0];
          sprite[2] = "";
          sprite[3] = 2;
        } else if (accion === "para") {
          inicio = "32";
          termino = "35";

          sprite[0] = json.animations[serie[direccion] + "/c" + inicio][0];
          sprite[1] = json.animations[serie[direccion] + "/c" + termino][0];
          sprite[2] = "para" + direccion;
          sprite[3] = 3;
        } else if (accion === "golp") {
          inicio = "08";
          termino = "13";

          sprite[0] = json.animations[serie[direccion] + "/c" + inicio][0];
          sprite[1] = json.animations[serie[direccion] + "/c" + termino][0];
          sprite[2] = "para" + direccion;
          sprite[3] = 2;
        } else if (accion === "espe") {
          inicio = "14";
          termino = "24";

          sprite[0] = json.animations[serie[direccion] + "/c" + inicio][0];
          sprite[1] = json.animations[serie[direccion] + "/c" + termino][0];
          sprite[2] = "para" + direccion;
          sprite[3] = 2;
        } else {
          sprite[0] = json.animations[serie[direccion] + "/c" + inicio][0];
          sprite[1] = json.animations[serie[direccion] + "/c" + termino][0];
          sprite[2] = accion + direccion;
          sprite[3] = 2;
        }
        return sprite;
      }

      function eventListener(id, equipo) {
        animation.addEventListener("mousedown", function () {
          grupos[id].addChildAt(oval, 0);
          oval.visible = true;
          expandir(id, equipo);
          store.criaturaDialog = {
            id,
            model: true,
          };

          //stop sprite animations
          for (var i = 0; i < spriteArray.length; i++) {
            spriteArray[i].stop();
          }

          stage.update();

          //re-play sprite animations
          for (var i = 0; i < spriteArray.length; i++) {
            spriteArray[i].play();
          }
        });
      }
    },
    criaturaNombre(id: string): string {
      const criaturas = this.criaturas;
      if (!criaturas) return "";
      return (criaturas[id] && criaturas[id].nombre) || "-";
    },
  },
});

// $("#gameArea").resize(function () {
//   batallaJs.ordenarGameArea();
// });

const loaderBatalla = {
  async start() {
    $("#loaderBatalla").css("display", "inherit");
    $("#verBatalla").addClass("noClick");
    await timeout(100);
  },
  stop() {
    $("#loaderBatalla").css("display", "none");
  },
};

export function razaClase(raza, clase) {
  const validRazas = ["humano", "goblin", "muerto"];
  const validClases = [
    "barbaro",
    "arquero",
    "mago",
    "healer",
    "paladin",
    "shinobi",
  ];

  //deprecated name
  if ("duende" == raza) {
    raza = "goblin";
  }

  if (validRazas.indexOf(raza) == -1) {
    console.log("wrong raza " + raza);
    raza = "humano";
  }
  if (validClases.indexOf(clase) == -1) {
    console.log("wrong clase " + clase);
    clase = "barbaro";
  }

  console.log("raza + clase: " + raza + clase);
  return raza + clase;
}
</script>

<style>
#muertes .muerte > div {
  overflow: hidden;
  text-overflow: ellipsis;
  width: 100% !important;
  font-size: 12px;
}
</style>