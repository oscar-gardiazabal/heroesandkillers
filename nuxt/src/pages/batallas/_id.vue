
<template>
  <div>
    <div id="pestanas" class="batalla-toolbar">
      <button type="button" class="minBoton" @click="infoBatalla">
        {{ $t("battle.statsBtn") }}
      </button>
    </div>

    <div
      id="gameArea"
      class="contenedor"
      style="position: relative; width: 100%; overflow: hidden"
    >
      <div class="arena-inner" style="position: relative; width: 100%">
        <div id="container">
          <canvas
            width="1400"
            height="500"
            style="width: 100%; max-width: 1400px; height: auto; display: block"
            ref="canvas"
          />
        </div>
        <div id="reproduccion" class="hud-reproduccion">
          <div id="rReplay" style="margin-right: 12px" @click="replay" />
          <div id="rMBack" @click="mback" />
          <div id="rPause" @click="pause" />
          <div id="rPlay" @click="play" />
          <div id="rMPlay" style="margin-right: 12px" @click="mplay" />
          <div id="r1Play" @click="play1" />
          <span class="frame-counter">{{ frame }}</span>
        </div>
        <div v-if="batallaTerminada && resultadoInfo" class="fin-batalla-overlay">
          <div class="fin-batalla-card">
            <div class="fin-batalla-titulo">{{ resultadoInfo.titulo }}</div>
            <div class="fin-batalla-ganador">{{ resultadoInfo.ganadorTexto }}</div>
            <div class="fin-batalla-marcador">
              <span class="fin-equipo">{{ resultadoInfo.localNombre }}</span>
              <span class="fin-score">{{ resultadoInfo.marcador }}</span>
              <span class="fin-equipo">{{ resultadoInfo.visitanteNombre }}</span>
            </div>
            <div class="fin-batalla-acciones">
              <button type="button" class="fin-btn fin-btn-primary" @click="replay">
                {{ $t("battle.replay") }}
              </button>
              <button type="button" class="fin-btn" @click="batallaTerminada = false">
                {{ $t("common.close") }}
              </button>
            </div>
          </div>
        </div>
        <div id="loaderBatalla" class="loader" />
      </div>
    </div>

    <div v-if="showStatsPanel" class="contenedor batalla-stats-panel">
      <div class="titulo batalla-stats-head">
        <span>{{ $t("battle.statsBtn") }}</span>
        <button type="button" class="minBoton" @click="showStatsPanel = false">
          {{ $t("common.close") }}
        </button>
      </div>
      <div class="cuerpo batalla-stats-body">
        <div v-if="resultadoInfo" class="batalla-stats-score">
          <strong>{{ resultadoInfo.localNombre }}</strong>
          <span class="fin-score">{{ resultadoInfo.marcador }}</span>
          <strong>{{ resultadoInfo.visitanteNombre }}</strong>
        </div>

        <div class="batalla-kills-box">
          <div class="batalla-subhead">{{ $t("battle.killsTitle") }}</div>
          <div v-if="!killFeed.length" class="batalla-empty">{{ $t("battle.noKills") }}</div>
          <div v-for="(k, idx) in killFeed" :key="idx" class="batalla-kill-row">
            <span class="kill-killer">{{ k.killer }}</span>
            <v-icon x-small color="amber">mdi-sword-cross</v-icon>
            <span class="kill-victim">{{ k.victim }}</span>
          </div>
        </div>

        <div v-if="selected" class="batalla-unit-box">
          <div class="batalla-subhead">{{ selected.nombre }} ({{ selected.raza }} · {{ selected.clase }})</div>
          <div class="batalla-unit-grid">
            <span>{{ $t("lineup.attitude") }}: <b>{{ selected.actitud }}</b></span>
            <span>{{ $t("cat.element") }}: <b>{{ selected.elemento || "-" }}</b></span>
            <span>{{ $t("cat.mutation") }}: <b>{{ selected.mutacion || "-" }}</b></span>
            <span>Max Hit: <b>{{ selected.golpeMax || 0 }}</b></span>
            <span>Max Heal: <b>{{ selected.curaMax || 0 }}</b></span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import * as $ from "jquery";
import LZString from "lz-string";
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";
import swal from "@/libraries/sweetalert";

import { API_URL, timeout } from "@/assets/js/utils";
import { documentLoad } from "@/assets/js/base";
import { loadImagenes } from "@/assets/js/common";
import { org } from "@/assets/js/ajax";
import { IAsprite, IAfin } from "@/assets/js/batalla/IAsprite";
import { campoBatallaX, campoBatallaY } from "@/assets/js/crearBatallas";

import perfilStore from "@/store/perfil";

import { Batalla } from "../../../../api/src/models/batalla";

declare global {
  interface Window {
    spriteJson: any;
  }
}

function getTicker(): any {
  return typeof createjs !== "undefined" ? createjs.Ticker : null;
}

export default Vue.extend({
  name: "Batallas",
  data() {
    const data = {
      visorBatallasIniciado: false,
      loadingBatalla: false,
      batallaTerminada: false,
      showStatsPanel: false,
      loadedBattleId: "",
      frame: 0,
      framerate: 1,
      loadBatalla: null as any,
      grupos: {} as any,
      selected: null as any,
      stageInstance: null as any,
      ovalInstance: null as any,
      spriteArray: [] as any[],
      ligaNames: {} as Record<string, string>,
    };
    return data as typeof data & {
      batallas?: Batalla[];
      batalla?: Batalla;
      equipo1?: any[];
      equipo2?: any[];
    };
  },
  computed: {
    perfil: () => perfilStore.perfil,
    division(): number | undefined {
      const perfil = this.perfil;
      if (!perfil) return;
      return perfil.division;
    },
    stage(): any {
      if (this.stageInstance) return this.stageInstance;
      const canvas = this.$refs.canvas;
      if (!canvas || typeof createjs === "undefined") return null;
      const stage = new createjs.Stage(canvas);
      stage.enableMouseOver();
      this.stageInstance = stage;
      return stage;
    },
    oval(): any {
      if (this.ovalInstance) return this.ovalInstance;
      if (typeof createjs === "undefined") return null;
      const newOval = new createjs.Shape();
      newOval.graphics
        .beginStroke("black")
        .beginFill("yellow")
        .drawEllipse(-21, 10, 45, 20);
      newOval.name = "oval";
      this.ovalInstance = newOval;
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
      if (!batalla || !batalla.res) return;
      try {
        return JSON.parse(batalla.res);
      } catch (_) {
        return undefined;
      }
    },
    muertes(): any[] {
      const res = this.res;
      if (!res || !res.muertes) return [];
      return String(res.muertes).split(",").filter(Boolean);
    },
    killFeed(): Array<{ killer: string; victim: string }> {
      return this.muertes.map((entry: string) => {
        const [kId, vId] = String(entry).split(":");
        const kObj = this.getCriaturaAlineacion(kId);
        const vObj = this.getCriaturaAlineacion(vId);
        return {
          killer: (kObj && kObj.nombre) || kId || "-",
          victim: (vObj && vObj.nombre) || vId || "-",
        };
      });
    },
    resultadoInfo(): {
      titulo: string;
      ganadorTexto: string;
      localNombre: string;
      visitanteNombre: string;
      marcador: string;
    } | null {
      const batalla: any = this.batalla;
      const res = this.res;
      if (!batalla || !res || !res.resultado) return null;

      const partes = String(res.resultado).split("-").map((n) => parseInt(n, 10) || 0);
      const ptsLocal = partes[0] || 0;
      const ptsVis = partes[1] || 0;
      const localNombre =
        batalla.eqLocName ||
        this.ligaNames[batalla.eqLocId] ||
        this.$t("battle.homeTeam");
      const visitanteNombre =
        batalla.eqVisName ||
        this.ligaNames[batalla.eqVisId] ||
        this.$t("battle.awayTeam");
      const perfilId = this.perfil && this.perfil.id;

      let ganadorTexto = this.$t("battle.draw");
      let titulo = this.$t("battle.finished");

      if (ptsLocal > ptsVis) {
        ganadorTexto = `${this.$t("battle.winner")} ${localNombre}`;
        if (perfilId) {
          titulo = batalla.eqLocId == perfilId ? this.$t("battle.victory") : batalla.eqVisId == perfilId ? this.$t("battle.defeat") : titulo;
        }
      } else if (ptsVis > ptsLocal) {
        ganadorTexto = `${this.$t("battle.winner")} ${visitanteNombre}`;
        if (perfilId) {
          titulo = batalla.eqVisId == perfilId ? this.$t("battle.victory") : batalla.eqLocId == perfilId ? this.$t("battle.defeat") : titulo;
        }
      }

      return {
        titulo,
        ganadorTexto,
        localNombre,
        visitanteNombre,
        marcador: ptsLocal + " - " + ptsVis,
      };
    },
    batallaId(): string | undefined {
      if (this.$route.params.id) {
        return this.$route.params.id;
      }

      const perfil = this.perfil;
      if (!perfil) return;

      const batallas = this.batallas;
      if (!Array.isArray(batallas) || !batallas.length) return;

      const perfilId = perfil.id;
      const batallasPerfil = batallas.filter((c) => {
        return c.eqLocId == perfilId || c.eqVisId == perfilId;
      });
      if (!batallasPerfil.length) return;

      const batCalc = batallasPerfil
        .filter((c) => c.calculos > 0)
        .sort((a, b) => b.fecha - a.fecha);

      if (batCalc.length && batCalc[0]) {
        return batCalc[0].id;
      }

      const now = Math.floor(Date.now() / 1000);
      const pasadas = batallasPerfil
        .filter((c) => c.fecha <= now)
        .sort((a, b) => b.fecha - a.fecha);
      if (pasadas.length) {
        return pasadas[0].id;
      }

      const ordenadas = [...batallasPerfil].sort((a, b) => a.fecha - b.fecha);
      return ordenadas[0] && ordenadas[0].id;
    },
  },
  asyncComputed: {
    async batallas(): Promise<Batalla[] | undefined> {
      const division = this.division;
      if (!division) return;
      const response = await axios.get(API_URL + "/batallas?division=" + division);
      return response && response.data;
    },
    async batalla(): Promise<Batalla | undefined> {
      const batallaId = this.batallaId;
      if (!batallaId) return;

      const cached = Array.isArray(this.batallas)
        ? this.batallas.find((b) => b.id == batallaId)
        : undefined;
      if (cached && cached.calculos > 0 && cached.res) {
        return cached;
      }

      const resp = await axios.get(API_URL + "/batallas/" + batallaId);
      const current = resp && resp.data;
      if (current && current.calculos > 0 && current.res) {
        return current;
      }

      const nowSec = Math.floor(Date.now() / 1000);
      if (current && Number(current.fecha || 0) > nowSec) {
        swal(this.$t("battle.notPlayedYet"), "", "info");
        return undefined;
      }

      const response = await axios.get(
        API_URL + "/batallas/calcular/" + batallaId
      );
      return (response && response.data) || undefined;
    },
    async equipo1(): Promise<any[] | undefined> {
      const batalla = this.batalla;
      if (!batalla) return;

      if (batalla.alinLoc) {
        return JSON.parse(batalla.alinLoc);
      }

      const eqId = batalla.eqLocId;
      const response = await axios.get(API_URL + "/usuarios/alin/" + eqId);
      return response && response.data;
    },
    async equipo2(): Promise<any[] | undefined> {
      const batalla = this.batalla;
      if (!batalla) return;

      if (batalla.alinVis) {
        return JSON.parse(batalla.alinVis);
      }

      const eqId = batalla.eqVisId;
      const response = await axios.get(API_URL + "/usuarios/alin/" + eqId);
      return response && response.data;
    },
  },
  watch: {
    batallaId: {
      immediate: true,
      handler(newId) {
        if (newId && this.loadedBattleId && newId !== this.loadedBattleId) {
          this.resetVisor();
        }
      },
    },
    batalla: {
      immediate: true,
      async handler(batalla) {
        if (batalla) {
          if (this.loadedBattleId && batalla.id !== this.loadedBattleId) {
            this.resetVisor();
          }
          this.reproduccionEvents();
          if (batalla.division) {
            try {
              const ligaRes = await axios.get(API_URL + "/usuarios/liga/" + batalla.division);
              const map: Record<string, string> = {};
              for (const u of (ligaRes && ligaRes.data) || []) {
                if (u && u.id) map[u.id] = u.username || u.id;
              }
              this.ligaNames = map;
            } catch (_) {}
          }
        }
      },
    },
  },
  mounted() {
    documentLoad();
  },
  activated() {
    if (this.batallaId && this.loadedBattleId && this.batallaId !== this.loadedBattleId) {
      this.resetVisor();
    }
  },
  deactivated() {
    const t = getTicker();
    if (t) t.removeEventListener("tick", this.tick);
  },
  beforeDestroy() {
    const t = getTicker();
    if (t) t.removeEventListener("tick", this.tick);
  },
  methods: {
    resetVisor() {
      const t = getTicker();
      if (t) {
        t.removeEventListener("tick", this.tick);
        t.setPaused(true);
      }
      if (this.stageInstance) {
        this.stageInstance.removeAllChildren();
        this.stageInstance.update();
      }
      this.visorBatallasIniciado = false;
      this.loadingBatalla = false;
      this.batallaTerminada = false;
      this.loadedBattleId = "";
      this.frame = 0;
      this.loadBatalla = null;
      this.grupos = {};
      this.spriteArray = [];
      this.selected = null;
    },
    getCriaturaAlineacion(id) {
      const batalla = this.batalla;
      if (!batalla) return null;

      try {
        const alinLoc = batalla.alinLoc ? JSON.parse(batalla.alinLoc) : this.equipo1 || [];
        for (let i = 0; i < alinLoc.length; i++) {
          if (alinLoc[i] && alinLoc[i].id == id) return alinLoc[i];
        }
      } catch (_) {}

      try {
        const alinVis = batalla.alinVis ? JSON.parse(batalla.alinVis) : this.equipo2 || [];
        for (let i = 0; i < alinVis.length; i++) {
          if (alinVis[i] && alinVis[i].id == id) return alinVis[i];
        }
      } catch (_) {}

      return null;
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
    async comprobarTipo(_tipo) {
      // No-op: academy lineups are already embedded in batalla.alinLoc / alinVis
    },
    async verBatalla(): Promise<boolean> {
      const batalla = this.batalla;
      const equipo1 = this.equipo1;
      const equipo2 = this.equipo2;
      const criaturas = this.criaturas;
      const stage = this.stage;

      if (!batalla || !batalla.res || !equipo1 || !equipo2 || !stage) {
        return false;
      }

      await loaderBatalla.start();
      stage.removeAllChildren();
      this.grupos = {};
      this.spriteArray = [];
      this.loadedBattleId = batalla.id;

      document.body.style.cursor = "wait";

      const parsedRes = JSON.parse(batalla.res);
      this.loadBatalla = parsedRes.batallaCompressed
        ? JSON.parse(LZString.decompressFromBase64(parsedRes.batallaCompressed) || "[]")
        : parsedRes.batalla;

      if (Array.isArray(this.loadBatalla) && this.loadBatalla.length && criaturas) {
        const frame0 = this.loadBatalla[0] || [];
        const golpeMaxById: Record<string, number> = {};
        const curaMaxById: Record<string, number> = {};
        for (const fr of this.loadBatalla) {
          for (const st of fr) {
            if (st.golpe) golpeMaxById[st.id] = Math.max(golpeMaxById[st.id] || 0, st.golpe);
            if (st.magia) golpeMaxById[st.id] = Math.max(golpeMaxById[st.id] || 0, st.magia);
            if (st.cura) curaMaxById[st.id] = Math.max(curaMaxById[st.id] || 0, st.cura);
          }
        }
        for (const st0 of frame0) {
          const c = criaturas[st0.id];
          if (c) {
            c.vida = st0.vida || (c.clase === "mago" ? (c.constitucion || 10) * 3 : (c.constitucion || 10) * 10);
            c.golpeMax = golpeMaxById[st0.id] || 25;
            c.curaMax = curaMaxById[st0.id] || 25;
            if (!c.velocidadProyectil) {
              c.velocidadProyectil = c.clase === "arquero" ? 30 : 15;
            }
          }
        }
      }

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
      const loadedSprites: Record<string, boolean> = {};

      for (var i = 0; i < equipos.length; i++) {
        var id = equipos[i].id;
        var criaturaItem = criaturas && criaturas[id];
        if (!criaturaItem) continue;
        var raza_clase = razaClase(criaturaItem.raza, criaturaItem.clase);

        (window as any).spriteJson = (window as any).spriteJson || {};

        if (!loadedSprites[raza_clase]) {
          loadedSprites[raza_clase] = true;
          promises.push(
            new Promise((resolve) => {
              $.ajax({
                url: org + "img/sprites/" + raza_clase + ".js",
                dataType: "script",
                error() {
                  console.log("sprite error " + raza_clase);
                  resolve("");
                },
                success() {
                  console.log("sprite success " + raza_clase);
                  resolve("");
                },
              });
            })
          );

          var spriteSrc = org + "img/sprites/" + raza_clase + ".png";
          imagenes.push(spriteSrc);
          (window as any).spriteImages = (window as any).spriteImages || {};
          ((rc, url) => {
            promises.push(
              new Promise((resolve) => {
                const img = new Image();
                img.onload = () => {
                  (window as any).spriteImages[rc] = img;
                  resolve("");
                };
                img.onerror = () => resolve("");
                img.src = url;
              })
            );
          })(raza_clase, spriteSrc);
        }
      }

      imagenes.push(
        org + "img/canvas/flecha.png",
        org + "img/canvas/magiaFuego.png",
        org + "img/canvas/flechaBack.png",
        org + "img/canvas/explosionMagia.png",
        org + "img/canvas/finSalto.png",
        org + "img/canvas/curar.png",
        org + "img/canvas/nova.png",
        org + "img/canvas/novafuego.png",
        org + "img/canvas/novahielo.png",
        org + "img/canvas/novarayo.png",
        org + "img/canvas/novaveneno.png",
        org + "img/canvas/novapiedra.png",
        org + "img/canvas/novanaturaleza.png",
        org + "img/canvas/efectofuego.png",
        org + "img/canvas/efectohielo.png",
        org + "img/canvas/efectorayo.png",
        org + "img/canvas/efectoveneno.png",
        org + "img/canvas/efectopiedra.png",
        org + "img/canvas/efectonaturaleza.png"
      );

      promises.push(loadImagenes(imagenes));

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
    tick(event?: any) {
      const t = getTicker();
      if (!t || t.getPaused() || (event && event.paused)) return;
      this.stepFrame();
    },
    stepFrame() {
      const stage = this.stage;
      const loadBatalla = this.loadBatalla;
      const grupos = this.grupos;
      const criaturas = this.criaturas;
      if (!stage || !loadBatalla || !loadBatalla.length) return;

      if (this.frame < 0) {
        this.frame = 0;
        this.pause();
      } else if (this.frame < loadBatalla.length) {
        var criaturasBatalla = loadBatalla[this.frame];
        for (let i = 0; i < criaturasBatalla.length; i++) {
          IAsprite(criaturasBatalla[i], grupos, criaturas, stage);
        }
        stage.update();
        this.frame += this.framerate;
      } else {
        var lastframe = loadBatalla.length - 1;
        var criaturasBatalla = loadBatalla[lastframe];
        for (let i = 0; i < criaturasBatalla.length; i++) {
          IAfin(criaturasBatalla[i], grupos, criaturas, stage);
        }
        stage.update();
        this.frame = loadBatalla.length;
        this.batallaTerminada = true;
        this.pause();
      }
    },
    setSpritesPaused(paused: boolean) {
      for (let i = 0; i < this.spriteArray.length; i++) {
        this.spriteArray[i].paused = paused;
      }
    },
    runBatalla() {
      loaderBatalla.stop();
      const t = getTicker();
      if (!t) return;
      t.removeEventListener("tick", this.tick);
      t.addEventListener("tick", this.tick);
      t.setPaused(false);
      t.setFPS(22);
    },
    expandir(id, _equipo) {
      const criaturas = this.criaturas;
      if (!criaturas || !criaturas[id]) return;
      this.selected = criaturas[id];
      this.showStatsPanel = true;
    },
    infoBatalla() {
      this.showStatsPanel = !this.showStatsPanel;
    },
    activar(icono) {
      $("#reproduccion div").removeClass("activo");
      $("#reproduccion div").css("background-position-y", 0);

      $("#reproduccion #" + icono).addClass("activo");
      $("#reproduccion #" + icono).css("background-position-y", "-50px");
    },
    async rBotones() {
      if (this.loadingBatalla) return;

      if (!this.visorBatallasIniciado) {
        this.loadingBatalla = true;
        try {
          if (!this.batalla || !this.equipo1 || !this.equipo2) {
            await loaderBatalla.start();
            for (let i = 0; i < 150; i++) {
              if (this.batalla && this.equipo1 && this.equipo2) break;
              await timeout(100);
            }
          }
          this.frame = 0;
          const ok = await this.verBatalla();
          if (ok) {
            this.visorBatallasIniciado = true;
          }
        } finally {
          loaderBatalla.stop();
          this.loadingBatalla = false;
        }
      } else {
        const t = getTicker();
        if (t) {
          t.setPaused(false);
          t.setFPS(22);
        }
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
      this.batallaTerminada = false;
      if (this.loadBatalla && this.frame >= this.loadBatalla.length) {
        this.frame = 0;
      }
      this.framerate = 1;
      this.activar("rPlay");
      this.setSpritesPaused(false);
      this.rBotones();
    },
    replay() {
      this.batallaTerminada = false;
      this.framerate = 1;
      this.frame = 0;
      this.activar("rPlay");
      this.setSpritesPaused(false);
      this.rBotones();
      this.mostrarRects();
    },
    pause() {
      this.activar("rPause");
      this.setSpritesPaused(true);
      const t = getTicker();
      if (t) t.setPaused(true);
    },
    mplay() {
      this.batallaTerminada = false;
      if (this.loadBatalla && this.frame >= this.loadBatalla.length) {
        this.frame = 0;
      }
      this.framerate = 1;
      this.activar("rMPlay");
      this.setSpritesPaused(false);
      this.rBotones();
      const t = getTicker();
      if (t) t.setFPS(44);
    },
    mback() {
      this.batallaTerminada = false;
      if (this.loadBatalla && this.frame >= this.loadBatalla.length) {
        this.frame = this.loadBatalla.length - 1;
      }
      this.framerate = -1;
      this.activar("rMBack");
      this.setSpritesPaused(false);
      this.rBotones();
      const t = getTicker();
      if (t) t.setFPS(44);
    },
    async play1() {
      if (!this.visorBatallasIniciado) {
        await this.rBotones();
      }
      this.pause();
      if (this.loadBatalla && this.frame < this.loadBatalla.length) {
        this.framerate = 1;
        this.stepFrame();
      }
    },
    crearCapas(criaturasCapa, equipoCapa) {
      const stage = this.stage;
      const criaturas = this.criaturas;
      const oval = this.oval;
      const expandir = this.expandir;
      const grupos = this.grupos;
      const localSprites = this.spriteArray;

      var redFilter = new createjs.ColorFilter(1, 0.5, 0.5, 1);

      var src;

      stage.enableMouseOver();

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

        src = org + "img/sprites/" + raza_clase + ".png";
        const cachedImg = (window as any).spriteImages && (window as any).spriteImages[raza_clase];
        if (cachedImg && cachedImg.complete && cachedImg.naturalWidth > 0) {
          image = cachedImg;
        } else {
          image = new Image();
          image.src = src;
        }

        var grupo: any = new createjs.Container();
        grupo.name = "grupo";
        grupo.elemento = (criaturas[id] && criaturas[id].elemento) || "";
        grupo.mutacion = (criaturas[id] && criaturas[id].mutacion) || "";
        grupo.clase = clase;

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
        Animaciones.frames = centerSpriteFrames(claseSprite, image);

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
        localSprites.push(animation);

        if (equipoCapa == 2) {
          sprite.createFilter("red", [redFilter]);
          animation.applyFilter("red");
        }

        animation.name = "sprite";
        animation.currentFrame = 0;
        animation.gotoAndPlay("paraDer");
        animation.cursor = "pointer";
        grupo.addChild(animation);

        eventListener(id, equipoCapa);

        const maxVida =
          (criaturas[id] && criaturas[id].vida) ||
          criaturasCapa[i].vida ||
          ((criaturasCapa[i].constitucion || 10) * (clase === "mago" ? 3 : 10));
        if (criaturas[id] && !criaturas[id].vida) {
          criaturas[id].vida = maxVida;
        }

        var subgrupo = new createjs.Container();
        subgrupo.name = "subgrupo";

        var rect = new createjs.Shape();
        rect.name = "rect";
        rect.graphics.clear().beginFill("#2ecc71").drawRect(-25, -50, 50, 6);
        subgrupo.addChild(rect);

        var contorno = new createjs.Shape();
        contorno.graphics.beginStroke("black").drawRect(-25, -50, 50, 6);
        subgrupo.addChild(contorno);

        for (var q = 1; q < maxVida / 50; q++) {
          var linea = new createjs.Shape();
          linea.graphics
            .beginStroke("rgba(0,0,0,0.35)")
            .drawRect(-25 + q * ((50 / maxVida) * 50), -50, 1, 5);
          subgrupo.addChild(linea);
        }

        grupo.addChild(subgrupo);
        stage.addChild(grupo);

        var capa = criaturasCapa[i];
        grupos[capa.id] = grupo;
      }

      function centerSpriteFrames(claseSprite, img) {
        const frames = claseSprite.frames.map((f) => f.slice());
        const anims = claseSprite.animations || {};
        const dirs = ["0", "45", "90", "135", "180", "225", "270", "315"];
        const adjusted = {};

        let scratchCanvas: HTMLCanvasElement | null = null;
        let ctx: CanvasRenderingContext2D | null = null;
        const canMeasurePixels =
          typeof document !== "undefined" && img && img.complete && img.naturalWidth > 0;
        if (canMeasurePixels) {
          scratchCanvas = document.createElement("canvas");
          ctx = scratchCanvas.getContext("2d");
        }

        const getPixelCenterX = (frame) => {
          const [fx, fy, fw, fh, , regX] = frame;
          if (ctx && scratchCanvas && fw > 0 && fh > 0) {
            try {
              if (scratchCanvas.width !== fw) scratchCanvas.width = fw;
              if (scratchCanvas.height !== fh) scratchCanvas.height = fh;
              ctx.clearRect(0, 0, fw, fh);
              ctx.drawImage(img, fx, fy, fw, fh, 0, 0, fw, fh);
              const data = ctx.getImageData(0, 0, fw, fh).data;
              let sumX = 0;
              let count = 0;
              for (let y = 0; y < fh; y++) {
                for (let x = 0; x < fw; x++) {
                  if (data[(y * fw + x) * 4 + 3] > 20) {
                    sumX += x;
                    count++;
                  }
                }
              }
              if (count > 0) return Math.round(sumX / count);
            } catch (e) {
              // fallback below
            }
          }
          return regX <= 6 ? Math.round(fw * 0.35) : regX;
        };

        for (let d = 0; d < dirs.length; d++) {
          const dir = dirs[d];
          const idleAnim = anims[dir + "/c32"];
          if (!idleAnim || idleAnim[0] == null) continue;
          const idleFrame = frames[idleAnim[0]];
          if (!idleFrame) continue;
          const targetRegX = getPixelCenterX(idleFrame);
          const dx = targetRegX - idleFrame[5];
          if (Math.abs(dx) <= 5) continue;

          const prefix = dir + "/";
          const keys = Object.keys(anims);
          for (let a = 0; a < keys.length; a++) {
            const key = keys[a];
            if (key.indexOf(prefix) !== 0) continue;
            const idx = anims[key] && anims[key][0];
            if (idx != null && frames[idx] && !adjusted[idx]) {
              frames[idx][5] += dx;
              adjusted[idx] = true;
            }
          }
        }
        return frames;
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
          sprite[2] = false;
          sprite[3] = 0.5;
        } else if (accion === "para") {
          inicio = "32";
          termino = "35";

          sprite[0] = json.animations[serie[direccion] + "/c" + inicio][0];
          sprite[1] = json.animations[serie[direccion] + "/c" + termino][0];
          sprite[2] = "para" + direccion;
          sprite[3] = 0.33;
        } else if (accion === "golp") {
          inicio = "08";
          termino = "13";

          sprite[0] = json.animations[serie[direccion] + "/c" + inicio][0];
          sprite[1] = json.animations[serie[direccion] + "/c" + termino][0];
          sprite[2] = "para" + direccion;
          sprite[3] = 0.5;
        } else if (accion === "espe") {
          inicio = "14";
          termino = "24";

          sprite[0] = json.animations[serie[direccion] + "/c" + inicio][0];
          sprite[1] = json.animations[serie[direccion] + "/c" + termino][0];
          sprite[2] = "para" + direccion;
          sprite[3] = 0.5;
        } else {
          sprite[0] = json.animations[serie[direccion] + "/c" + inicio][0];
          sprite[1] = json.animations[serie[direccion] + "/c" + termino][0];
          sprite[2] = accion + direccion;
          sprite[3] = 0.5;
        }
        return sprite;
      }

      function eventListener(id, equipo) {
        animation.addEventListener("mousedown", function () {
          if (oval) {
            grupos[id].addChildAt(oval, 0);
            oval.visible = true;
          }
          expandir(id, equipo);

          for (var i = 0; i < localSprites.length; i++) {
            localSprites[i].stop();
          }

          stage.update();

          for (var i = 0; i < localSprites.length; i++) {
            localSprites[i].play();
          }
        });
      }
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
#resultadosBatalla table {
  table-layout: fixed;
}
#resultadosBatalla #resultado {
  width: 40px;
}
#resultadosBatalla #equipoLocal,
#resultadosBatalla #equipoVisitante {
  text-overflow: ellipsis;
}
#resultadosBatalla #equipoLocal {
  text-align: right;
}
#resultadosBatalla #equipoVisitante {
  text-align: left;
}
</style>

<style scoped>
canvas {
  background-repeat: repeat;
}
.batalla-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 10px;
}
.hud-reproduccion {
  top: 10px !important;
  left: 12px !important;
  transform: scale(1) !important;
  background: rgba(20, 14, 9, 0.82);
  border: 1px solid rgba(212, 166, 74, 0.4);
  border-radius: 999px;
  padding: 4px 12px;
  backdrop-filter: blur(4px);
}
.frame-counter {
  margin-left: 10px;
  font-weight: 700;
  font-size: 13px;
  line-height: 25px;
  color: #ffd56b;
  font-variant-numeric: tabular-nums;
}
.fin-batalla-overlay {
  position: absolute;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(3px);
}
.fin-batalla-card {
  min-width: 280px;
  max-width: 90%;
  padding: 20px 26px;
  border-radius: 10px;
  background: linear-gradient(180deg, #3c2f1e 0%, #241b10 100%);
  border: 2px solid #d4a64a;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.65);
  color: #f7eed6;
  text-align: center;
}
.fin-batalla-titulo {
  font-size: 22px;
  font-weight: 700;
  color: #ffd56b;
  margin-bottom: 6px;
}
.fin-batalla-ganador {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 12px;
}
.fin-batalla-marcador {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 8px 12px;
  margin-bottom: 16px;
  background: rgba(0, 0, 0, 0.35);
  border-radius: 6px;
}
.fin-equipo {
  font-size: 14px;
  font-weight: 500;
}
.fin-score {
  font-size: 20px;
  font-weight: 700;
  color: #ffd56b;
}
.fin-batalla-acciones {
  display: flex;
  justify-content: center;
  gap: 10px;
}
.fin-btn {
  padding: 7px 16px;
  border-radius: 6px;
  border: 1px solid #b88b32;
  background: rgba(255, 255, 255, 0.12);
  color: #f7eed6;
  font-weight: 600;
  cursor: pointer;
}
.fin-btn-primary {
  background: #d4a64a;
  color: #1f160c;
}
.batalla-stats-panel {
  margin-top: 12px;
}
.batalla-stats-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.batalla-stats-body {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.batalla-stats-score {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.28);
}
.batalla-subhead {
  font-size: 13px;
  font-weight: 700;
  color: #ffd56b;
  margin-bottom: 6px;
}
.batalla-empty {
  font-size: 13px;
  color: var(--hk-text-muted);
}
.batalla-kill-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  padding: 4px 0;
}
.kill-killer {
  font-weight: 700;
  color: #ffd56b;
}
.batalla-unit-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 13px;
}
</style>