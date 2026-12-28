<template>
  <div id="page--alineacion">
    <div
      class="contenedor alineacion-pane alineacion-pane--left"
    >
      <v-data-table
        disable-pagination
        hide-default-footer
        hide-default-header
        mobile-breakpoint="0"
        :items="equipoSort"
        :headers="[
          { sortable: false },
          { value: 'media', text: 'Ø', align: 'end' },
          { sortable: false },
        ]"
      >
        <template v-slot:item="{ item }">
          <tr
            :class="enAlineacion(item.id) ? 'activo' : ''"
            @click="click(item)"
          >
            <td class="col1">
              <span class="name"> {{ getNombre(item) }}</span>
            </td>
            <td style="width: 35px; text-align: right">
              <span style="white-space: nowrap"
                >Ø{{ getMedia(item.media) }}</span
              >
            </td>
            <td class="col2">
              <CriaturaIconos :criatura="item" />
            </td>
          </tr>
        </template>
      </v-data-table>
    </div>

    <div class="alineacion-pane alineacion-pane--right">
      <div style="height: 88px; padding: 0 8px">
        <div v-if="posicion">
          <v-select
            v-model="posicion.actitud"
            hide-details
            style="margin-top: 0"
            :items="actitudesDisponibles"
            item-text="text"
            item-value="value"
          />
          <v-select
            v-model="posicion.clase"
            hide-details
            style="margin-top: 0"
            :items="clasesDisponibles"
            item-text="text"
            item-value="value"
          />
        </div>
      </div>

      <canvas
        ref="canvasAlineacion"
        id="canvasAlineacion"
        class="canvasAlineacion"
        :width="canvasAncho"
        :height="canvasAlto"
      />

      <div
        style="position: absolute; bottom: 8px; right: 8px"
        class="boton"
        @click="guardar"
      >
        {{ $t("common.save") }}
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import $ from "@/libraries/jquery";
import Vue from "@/libraries/vue";
import swal from "@/libraries/sweetalert";
import axios from "@/libraries/axios";

import CriaturaIconos from "@/components/CriaturaIconos.vue";

import { API_URL } from "@/assets/js/utils";
import {
  loadImagenes,
  getNombre,
  getMedia,
} from "@/assets/js/common";

import perfilStore from "@/store/perfil";

import { Criatura } from "../../../api/src/models/criatura";

const posX = 3;
const posY = 5;

export default Vue.extend({
  name: "Alineacion",
  components: {
    CriaturaIconos,
  },
  data() {
    return {
      isMounted: false,
      alineacion: {} as any,
      canvas: null as any,
      stage: null as any,
      rects: {} as Record<string, any>,
      gridX: null as number | null,
      gridY: null as number | null,
      selectX: 0,
      selectY: 0,
      activo: null as any,
      viewportW: 1024,
      viewportH: 768,
    };
  },
  computed: {
    perfil: () => perfilStore.perfil,
    equipo: () => perfilStore.equipo,
    equipoSort(): Criatura[] {
      const equipo = this.equipo;
      if (!equipo) return [];
      return [...equipo].sort((a, b) => (b.media || 0) - (a.media || 0));
    },
    scale(): number {
      const canvas = this.canvas;
      if (!canvas) return 1;
      return $(canvas).height() / 1000 || 1;
    },
    canvasAncho(): number {
      return Math.max(160, Math.floor(this.viewportW / 2));
    },
    canvasAlto(): number {
      return Math.max(220, this.viewportH - 52 - 58 - 104);
    },
    mountedAlineacion(): any {
      const isMounted = this.isMounted;
      const equipo = this.equipo;
      const alineacion = this.alineacion;
      if (!isMounted || !equipo) return;
      return alineacion;
    },
    posicionId(): any {
      const alineacion = this.alineacion;
      const gridX = this.gridX;
      const gridY = this.gridY;

      for (const id in alineacion) {
        const pos = alineacion[id];
        if (pos.x === gridX && pos.y === gridY) return id;
      }
    },
    posicion(): any {
      const alineacion = this.alineacion;
      const posicionId = this.posicionId;
      if (!alineacion || !posicionId) return;
      return alineacion[posicionId];
    },
    actitudesDisponibles(): Array<{ value: string; text: string }> {
      return [
        { value: "agresivo", text: this.$t("lineup.attAggressive") },
        { value: "moderado", text: this.$t("lineup.attModerate") },
        { value: "cauto", text: this.$t("lineup.attCautious") },
      ];
    },
    clasesDisponibles(): Array<{ value: string; text: string }> {
      const base = [
        { value: "barbaro", text: this.$t("class.barbaro") },
        { value: "arquero", text: this.$t("class.arquero") },
        { value: "mago", text: this.$t("class.mago") },
      ];
      const equipo = this.equipo || [];
      const criatura = equipo.find((c) => c.id === this.posicionId);
      const raza = criatura && criatura.raza === "duende" ? "goblin" : criatura && criatura.raza;
      if (raza === "humano") {
        base.push({ value: "shinobi", text: `${this.$t("class.shinobi")} ${this.$t("lineup.specialSuffix")}` });
      } else if (raza === "goblin") {
        base.push({ value: "healer", text: `${this.$t("class.healer")} ${this.$t("lineup.specialSuffix")}` });
      } else if (raza === "muerto") {
        base.push({ value: "paladin", text: `${this.$t("class.paladin")} ${this.$t("lineup.specialSuffix")}` });
      }
      return base;
    },
  },
  watch: {
    "perfil.alin": {
      immediate: true,
      handler(alin) {
        if (alin && typeof alin === "string") {
          try {
            const parsed = JSON.parse(alin);
            if (Array.isArray(parsed)) {
              const map: Record<string, any> = {};
              for (const item of parsed) {
                if (!item || !item.id) continue;
                const pos = Number(item.posicion) || 0;
                map[item.id] = {
                  x: Math.floor(pos / 5),
                  y: pos % 5,
                  clase: item.clase || "barbaro",
                  actitud: item.actitud || "moderado",
                };
              }
              this.alineacion = map;
            } else if (parsed && typeof parsed === "object") {
              this.alineacion = parsed;
            }
          } catch (_) {
            this.alineacion = {};
          }
        } else {
          this.alineacion = {};
        }
      },
    },
    mountedAlineacion: {
      immediate: true,
      async handler(alineacion) {
        if (typeof createjs === "undefined") return;
        const nuevoCanvas = this.nuevoCanvas;
        const crearGrupo = this.crearGrupo;

        if (alineacion) {
          const stage = nuevoCanvas();
          if (!stage) return;

          for (const id in alineacion) {
            const pos = alineacion[id];
            await crearGrupo(id, pos);
          }

          await loadImagenes([
            "/img/alineacion/clase.png",
            "/img/alineacion/actitud.png",
          ]);

          stage.update();
        }
      },
      deep: true,
    },
  },
  async mounted(): Promise<void> {
    this.updateViewport();
    if (typeof window !== "undefined") {
      window.addEventListener("resize", this.onWindowResize);
    }
    this.isMounted = true;
  },
  beforeDestroy(): void {
    if (typeof window !== "undefined") {
      window.removeEventListener("resize", this.onWindowResize);
    }
  },
  methods: {
    getMedia,
    getNombre,
    updateViewport(): void {
      if (typeof window === "undefined") return;
      this.viewportW =
        window.innerWidth ||
        (document.documentElement && document.documentElement.clientWidth) ||
        1024;
      this.viewportH =
        window.innerHeight ||
        (document.documentElement && document.documentElement.clientHeight) ||
        768;
    },
    onWindowResize(): void {
      this.updateViewport();
      this.$nextTick(() => {
        if (this.isMounted && this.alineacion && typeof createjs !== "undefined") {
          const stage = this.nuevoCanvas();
          if (!stage) return;
          for (const id in this.alineacion) {
            this.crearGrupo(id, this.alineacion[id]);
          }
          stage.update();
        }
      });
    },
    highlightCell(container: any): void {
      if (!container || typeof createjs === "undefined") return;
      const canvasAncho = this.canvasAncho;
      const canvasAlto = this.canvasAlto;
      const rect = container.getChildByName("rect");
      if (!rect) return;
      rect.graphics.clear().beginRadialGradientFill(
        ["rgba(255, 0, 0, 0.4)", "rgba(255, 0, 0, 0.1)"],
        [1, 0],
        (canvasAncho / posX) * 0.5,
        (canvasAlto / posY) * 0.5,
        0,
        (canvasAncho / posX) * 0.5,
        (canvasAlto / posY) * 0.5,
        canvasAncho / 3 > canvasAlto / 5 ? canvasAncho / 3 : canvasAlto / 5
      );
      this.drawRect(rect);
    },
    nuevoCanvas() {
      if (typeof createjs === "undefined") return;
      let stage = this.stage;
      const canvasAncho = this.canvasAncho;
      const canvasAlto = this.canvasAlto;
      const rects = this.rects;

      const drawRect = this.drawRect;
      const rectListener = this.rectListener;

      this.canvas = this.$refs.canvasAlineacion;
      const canvas = this.canvas;

      if (!canvas) {
        return;
      }

      if (!stage) {
        stage = new createjs.Stage(canvas);
        createjs.Touch.enable(stage);
        this.stage = stage;
      }

      stage.removeAllChildren();

      const color = createjs.Graphics.getRGB(0, 0, 0, 0.2);

      for (let i = 0; i < posY - 1; i++) {
        const alto = (canvasAlto / posY) * (i + 1);

        const h = new createjs.Shape();
        h.graphics.beginStroke(color).moveTo(0, alto).lineTo(canvasAncho, alto);

        stage.addChild(h);
      }

      for (let i = 0; i < posX - 1; i++) {
        const ancho = (canvasAncho / posX) * (i + 1);

        const v = new createjs.Shape();
        v.graphics
          .beginStroke(color)
          .moveTo(ancho, 0)
          .lineTo(ancho, this.canvasAlto);

        stage.addChild(v);
      }

      const none = createjs.Graphics.getRGB(0, 0, 0, 0.01);

      for (let i = 0; i < posX; i++) {
        for (let j = 0; j < posY; j++) {
          const container = new createjs.Container();
          container.name = "container " + i + j;
          rects["pos" + (i * 5 + j)] = container;

          const rect = new createjs.Shape();
          rect.name = "rect";
          rect.graphics.beginFill(none);
          drawRect(rect);

          (container as any).i = i;
          (container as any).j = j;
          container.x = (canvasAncho / posX) * i;
          container.y = (canvasAlto / posY) * j;
          container.addChild(rect);

          stage.addChild(container);
          rectListener(container);
        }
      }

      if (this.gridX !== null && this.gridY !== null) {
        const selectedContainer = rects["pos" + (this.gridX * 5 + this.gridY)];
        if (selectedContainer) {
          this.activo = selectedContainer;
          this.highlightCell(selectedContainer);
        }
      }

      return stage;
    },
    drawRect(container): void {
      const canvasAncho = this.canvasAncho;
      const canvasAlto = this.canvasAlto;
      container.graphics.drawRect(0, 0, canvasAncho / 3, canvasAlto / 5);
    },
    rectListener(container): void {
      const onCriaturaRelease = this.onCriaturaRelease;
      container.addEventListener("click", function () {
        onCriaturaRelease(container);
      });
    },
    dropCriatura(criatura?: Criatura): void {
      const alineacion = this.alineacion;

      if (!criatura) {
        return;
      }

      if (this.gridX === null || this.gridY === null) {
        swal(this.$t("lineup.selectCell"), "", "info");
        return;
      }

      const criaturaId = criatura.id;
      const existingSelf = alineacion[criaturaId];
      const occupantId = Object.keys(alineacion).find(
        (id) =>
          id !== criaturaId &&
          alineacion[id] &&
          alineacion[id].x === this.gridX &&
          alineacion[id].y === this.gridY
      );

      if (!existingSelf && !occupantId && Object.keys(alineacion).length >= 5) {
        swal(this.$t("lineup.max5"), "", "warning");
        return;
      }

      if (occupantId) {
        if (existingSelf) {
          Vue.set(alineacion, occupantId, {
            ...alineacion[occupantId],
            x: existingSelf.x,
            y: existingSelf.y,
          });
        } else {
          Vue.delete(alineacion, occupantId);
        }
      }

      const actitud = (existingSelf && existingSelf.actitud) || "moderado";
      const rawClase =
        (existingSelf && existingSelf.clase) ||
        (criatura.clases ? criatura.clases.split(";")[0].split(":")[0] : "") ||
        "barbaro";

      Vue.set(alineacion, criaturaId, {
        clase: rawClase,
        actitud,
        x: this.gridX,
        y: this.gridY,
      });
    },
    async crearGrupo(id: string, atributos): Promise<void> {
      const equipo = this.equipo;

      const canvasAncho = this.canvasAncho;
      const canvasAlto = this.canvasAlto;
      const rects = this.rects;
      const x = atributos.x;
      const y = atributos.y;
      const grupo = this.grupo;

      if (!equipo) {
        swal("!equipo");
        return;
      }

      var oX = (canvasAncho / posX) * 0.5;
      var oY = (canvasAlto / posY) * 0.5;

      const criatura = equipo.find((c) => c.id == id);
      if (!criatura) {
        console.warn("!criatura", id);
        return;
      }

      const contenedor = rects["pos" + (x * 5 + y)];
      const elem = grupo(criatura, id, atributos);
      contenedor.addChild(elem);
      elem.x = oX;
      elem.y = oY;
    },
    grupo(criatura: Criatura, id: string, atributos): any {
      const alineacion = this.alineacion;
      const scale = this.scale;

      // const criaturasCanvas = this.criaturasCanvas;
      const claseImg = this.claseImg;
      const actitudImg = this.actitudImg;
      const textoAlineacion = this.textoAlineacion;

      const grupo = new createjs.Container();

      const raza = (atributos.raza = criatura.raza);
      const clase = atributos.clase;
      const actitud = atributos.actitud;

      const image1 = new Image();
      image1.src = "/img/alineacion/clase.png";

      let imgClase = new createjs.Bitmap(image1);
      imgClase = claseImg(imgClase, atributos);
      imgClase.scaleX = scale;
      imgClase.scaleY = scale;
      imgClase.x = -150 * imgClase.scaleX;
      imgClase.y = -150 * imgClase.scaleY;
      imgClase.name = "imgClase";

      const image2 = new Image();
      image2.src = "/img/alineacion/actitud.png";

      let imgActitud = new createjs.Bitmap(image2);
      imgActitud = actitudImg(imgActitud, actitud);
      imgActitud.scaleX = scale;
      imgActitud.scaleY = scale;
      imgActitud.x = -50 * imgActitud.scaleX;
      imgActitud.y = -50 * imgActitud.scaleY;
      imgActitud.name = "imgActitud";

      const text = new createjs.Text(
        textoAlineacion(id),
        "16px Calibri",
        "black"
      );
      text.x = 0;
      text.y = 80 * scale;
      text.textBaseline = "alphabetic";
      text.name = "text";

      // grupo.name = "criatura";
      grupo.cursor = "pointer";

      (grupo as any).id = id;
      (grupo as any).actitud = actitud;
      (grupo as any).clase = clase;
      (grupo as any).raza = raza;
      (grupo as any).nombre = getNombre(criatura);

      grupo.addChild(imgClase);
      grupo.addChild(imgActitud);
      grupo.addChild(text);

      const button = new createjs.Container();
      button.x = 5;
      button.y = -50;

      const square = new createjs.Shape();
      square.graphics.beginFill("black");
      square.graphics.drawRect(0, 0, 20, 20);
      button.addChild(square);

      const x = new createjs.Text("x", "20px Calibri", "red");
      x.x = 5;
      x.y = -1;
      button.addChild(x);

      grupo.addChild(button);
      const removePrompt = this.$t("lineup.removeConfirm");
      button.addEventListener("click", async function (evt) {
        const ok = await swal(removePrompt);
        if (!ok) return;
        Vue.delete(alineacion, id);
        delete alineacion[id];
      });

      return grupo;
    },
    claseImg(img, atributos) {
      let x = 0;
      let y = 0;

      let raza = atributos.raza;
      const clase = atributos.clase;

      if (raza == "duende") raza = "goblin";

      if (raza == "humano") {
        y = 0;
      } else if (raza == "goblin") {
        y = 300;
      } else if (raza == "muerto") {
        y = 600;
      }

      if (clase == "barbaro") {
        x = 0;
      } else if (clase == "arquero") {
        x = 300;
      } else if (clase == "mago") {
        x = 600;
      } else if (clase == "shinobi" || clase == "healer" || clase == "paladin") {
        x = 900;
      }

      img.sourceRect = {
        x: x,
        y: y,
        width: 300,
        height: 300,
      };
      return img;
    },
    actitudImg(img, actitud: string) {
      if (actitud == "cauto") {
        img.sourceRect = {
          x: 0,
          y: 0,
          width: 30,
          height: 30,
        };
      } else if (actitud == "moderado") {
        img.sourceRect = {
          x: 30,
          y: 0,
          width: 30,
          height: 30,
        };
      } else if (actitud == "agresivo") {
        img.sourceRect = {
          x: 60,
          y: 0,
          width: 30,
          height: 30,
        };
      }
      return img;
    },
    textoAlineacion(id: string): string {
      const equipo = this.equipo;
      if (!equipo) return "";

      const criatura = equipo.find((c) => c.id == id);
      if (!criatura) return "";

      return getNombre(criatura);
    },
    onCriaturaRelease(container): void {
      const activo = this.activo;
      const stage = this.stage;
      const drawRect = this.drawRect;
      const none = createjs.Graphics.getRGB(0, 0, 0, 0.01);

      if (activo) {
        const rect = activo.getChildByName("rect");
        rect.graphics.clear().beginFill(none);
        drawRect(rect);
        this.activo = null;
      }

      if (activo != container) {
        this.activo = container;
        this.highlightCell(container);
        this.gridX = container.i;
        this.gridY = container.j;
      } else {
        this.gridX = null;
        this.gridY = null;
      }

      stage.update();
    },
    select: function (criatura) {
      this.dropCriatura(criatura);
    },
    click(criatura) {
      this.select(criatura);
    },
    async guardar(): Promise<void> {
      const alineacion = this.alineacion;
      const alin = JSON.stringify(alineacion);
      const response = await axios.post(API_URL + "/usuarios/me", { alin });
      if (!response) return;

      if (perfilStore.perfil) {
        Vue.set(perfilStore.perfil, "alin", alin);
      }
      swal(this.$t("lineup.saved"), "", "success");
    },
    enAlineacion(criaturaId: string): boolean {
      const alineacion = this.alineacion;
      if (!alineacion) return false;
      return !!alineacion[criaturaId];
    },
  },
});
</script>

<style>
#page--alineacion table {
  table-layout: fixed;
}
#page--alineacion td {
  padding: 0 5px;
}
#page--alineacion .activo {
  background-color: #cd9f3b;
}
#page--alineacion .alineacion-pane {
  position: fixed;
  width: 50%;
  top: calc(52px + env(safe-area-inset-top, 0px));
  bottom: calc(58px + env(safe-area-inset-bottom, 0px));
  overflow-y: auto;
}
#page--alineacion .alineacion-pane--left {
  left: 0;
}
#page--alineacion .alineacion-pane--right {
  right: 0;
  overflow: hidden;
}
</style>

<style scoped>
.col1 {
  overflow: hidden;
  text-overflow: ellipsis;
}
.col2 {
  width: 118px;
  text-align: right;
  white-space: nowrap;
}
.name {
  white-space: nowrap;
}
</style>