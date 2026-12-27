import * as $ from 'jquery';
import axios from "@/libraries/axios";

import { API_URL } from "@/assets/js/utils";
import { error } from "@/assets/js/error";

import {
  isCanvasSupported,
  getApodo,
  confirmacion,
  stopPropagation,
  timePropagation,
  getObjById,
  loadImagenes,
  getNombre
} from "@/assets/js/common";

export var alineacionObj = {
  contenedor: null as any,
  canvas: null as any,
  stage: null as any,
  activo: null as any,
  atributos: null as any,
  botonAsignar: null as any,
  lista: null as any,
  claseSelect: null as any,
  actitudSelect: null as any,
  nombre: null as any,
  obj: {} as any,
  criaturas: [] as any[],
  seleccion: {} as any,
  drag: false,
  dragId: 0,
  posX: 3,
  posY: 5,
  scale: 1,
  canvasAncho: 0,
  canvasAlto: 0,
  alineacion: "",
  selectX: 0,
  selectY: 0,
  gridX: 0,
  gridY: 0,
  rects: {} as any,
  oval: new createjs.Shape(),
  startCanvas() {
    this.externalEvents();
    this.criaturas = [];

    if (!isCanvasSupported()) {
      this.contenedor.removeClass("swipRight");
    }

    this.canvasAncho = this.contenedor.width();
    this.canvasAlto = this.contenedor.height() - this.contenedor.find(".titulo").height() - 15;
    this.canvas.height = this.canvasAlto;
    this.canvas.width = this.canvasAncho;

    this.stage = new createjs.Stage(this.canvas);
    createjs.Touch.enable(this.stage);
    this.scale = $(this.canvas).height() / 1000;

    var color = createjs.Graphics.getRGB(0, 0, 0, 0.2);

    for (let i = 0; i < this.posY - 1; i++) {
      var alto = this.canvasAlto / (this.posY) * (i + 1);

      var h = new createjs.Shape();
      h.graphics.beginStroke(color).moveTo(0, alto).lineTo(this.canvasAncho, alto);

      this.stage.addChild(h);
    }

    for (let i = 0; i < this.posX - 1; i++) {
      var ancho = this.canvasAncho / (this.posX) * (i + 1);

      var v = new createjs.Shape();
      v.graphics.beginStroke(color).moveTo(ancho, 0).lineTo(ancho, this.canvasAlto);

      this.stage.addChild(v);
    }

    this.oval.graphics.beginStroke("black").beginFill("yellow").drawEllipse(-36, 30, 90, 40);
    this.oval.name = "oval";
    this.oval.scaleX = this.scale;
    this.oval.scaleY = this.scale;

    var none = createjs.Graphics.getRGB(0, 0, 0, 0.01);
    for (let i = 0; i < this.posX; i++) {
      for (let j = 0; j < this.posY; j++) {
        var container = new createjs.Container();
        this.rects["pos" + (i * 5 + j)] = container;
        var rect = new createjs.Shape();
        rect.name = "rect";
        rect.graphics.beginFill(none);
        this.drawRect(rect);
        container.i = i;
        container.j = j;
        container.x = this.canvasAncho / this.posX * i;
        container.y = this.canvasAlto / this.posY * j;
        container.addChild(rect);
        this.stage.addChild(container);
        this.rectListener(container);
      }
    }

    this.colocarAlineaciones();
  },
  rectListener(container) {
    var ths = this;
    container.addEventListener("mousedown", function (evt) {
      if (!stopPropagation) {
        timePropagation();

        var quieto = true;
        var criatura = container.getChildByName("criatura");

        var x = evt.stageX;
        var y = evt.stageY;
        if (criatura) {
          criatura.scaleX = 1.1;
          criatura.scaleY = 1.1;
          ths.stage.update();

          setTimeout(function () {
            if (quieto) {
              quieto = false;
              ths.dragId = criatura.id;
              criatura.addChildAt(ths.oval, 0);
              criatura.scaleX = 1.3;
              criatura.scaleY = 1.3;
              criatura.x = x - container.x;
              criatura.y = y - container.y;
              ths.stage.update();

              evt.addEventListener("mousemove", function (e) {
                console.log("mousemove");
                criatura.x = e.stageX - container.x;
                criatura.y = e.stageY - container.y;
                ths.stage.update();
              });
              evt.addEventListener("mouseup", function (e) {
                console.log("mouseup");
                ths.gridX = Math.floor(e.stageX / (ths.canvasAncho / ths.posX));
                ths.gridY = Math.floor(e.stageY / (ths.canvasAlto / ths.posY));
                criatura.x = e.stageX - container.x;
                criatura.y = e.stageY - container.y;
                criatura.scaleX = 1;
                criatura.scaleY = 1;
                ths.dropCriatura();
                timePropagation();
              });
            }
          }, 1400);
        }
        evt.addEventListener("mousemove", function () {
          if (Math.abs(evt.stageX - x) + Math.abs(evt.stageY - y) > 10) {
            quieto = false;
          }
        });
        evt.addEventListener("mouseup", function () {
          if (quieto) {
            quieto = false;
            ths.onCriaturaRelease(container);
          }
          if (criatura) {
            criatura.scaleX = 1;
            criatura.scaleY = 1;
            ths.stage.update();
          }
          evt = null;
        });
      }
    });
  },
  onCriaturaRelease(container) {
    var activo = this.activo == container;

    var inside = false;
    var selec = false;

    var criatura = container.getChildByName("criatura");
    if (criatura !== null) {
      inside = true;
      if (criatura.getChildByName("oval") !== null) {
        selec = true;
      }
    }

    var none = createjs.Graphics.getRGB(0, 0, 0, 0.01);
    var rect;
    if (inside === false || (inside && selec)) {
      if (activo) {
        rect = this.activo.getChildByName("rect");
        rect.graphics.clear().beginFill(none);
        this.drawRect(rect);
        this.activo = null;
        this.lista.removeClass("swipRight");

      } else {
        if (this.activo) {
          rect = this.activo.getChildByName("rect");
          rect.graphics.clear().beginFill(none);
          this.drawRect(rect);
          this.activo = null;
        }
        this.activo = container;
        rect = container.getChildByName("rect");
        rect.graphics.beginRadialGradientFill(["rgba(255, 0, 0, 0.4)", "rgba(255, 0, 0, 0.1)"], [1, 0],
          this.canvasAncho / this.posX * 0.5, this.canvasAlto / this.posY * 0.5,
          0,
          this.canvasAncho / this.posX * 0.5, this.canvasAlto / this.posY * 0.5,
          this.canvasAncho / 3 > this.canvasAlto / 5 ? this.canvasAncho / 3 : this.canvasAlto / 5);

        this.drawRect(rect);
        this.stage.update();

        this.gridX = container.i;
        this.gridY = container.j;

        this.lista.addClass("swipRight");
      }
      this.atributos.removeClass("swipRight");
      var criat = this.oval.parent;
      if (criat !== null) {
        criat.removeChild(this.oval);
      }
      this.stage.update();

    } else {
      if (this.activo) {
        rect = this.activo.getChildByName("rect");
        rect.graphics.clear().beginFill(none);
        this.drawRect(rect);
        this.activo = null;
      }
      this.lista.removeClass("swipRight");
      for (var i = 0; i < this.criaturas.length; i++) {
        if (this.criaturas[i].parent.i === container.i && this.criaturas[i].parent.j === container.j) {
          var grupo = this.criaturas[i];
          this.atributos.addClass("swipRight");
          this.nombre.html(grupo.nombre);
          this.actitudSelect.val(grupo.actitud);
          this.claseSelect.val(grupo.clase);

          this.seleccion = grupo;
          grupo.addChildAt(this.oval, 0);
          this.stage.update();
        }
      }
    }
  },
  drawRect(elem) {
    const canvasAncho = this.canvasAncho;
    const canvasAlto = this.canvasAlto;
    elem.graphics.drawRect(0, 0, canvasAncho / 3, canvasAlto / 5);
  },
  dropCriatura() {
    const id = this.dragId;
    const obj = this.obj;
    const crearGrupo = this.crearGrupo;

    var criatura = getObjById(obj, id);
    var actitud = 'moderado';
    var clase = criatura.clases ? criatura.clases.split(";")[0].split(":")[0] : 'barbaro';

    var atributos = {
      clase: clase,
      actitud: actitud
    };

    crearGrupo(id, atributos);
  },
  colocarAlineaciones() {
    const global = globalStore.global;
    var ths = this;

    var perfil = global.perfil;
    if (typeof perfil[ths.alineacion] !== 'undefined' && perfil[ths.alineacion] !== '') {

      var alineacionArray = global.alin;

      for (var i = 0; i < alineacionArray.length; i++) {
        var id = alineacionArray[i].id;
        var posicion = alineacionArray[i].posicion;

        var posicionX = Math.floor(posicion / 5);
        var posicionY = posicion - posicionX * 5;

        ths.gridX = posicionX;
        ths.gridY = posicionY;

        ths.crearGrupo(id, {
          clase: alineacionArray[i].clase,
          actitud: alineacionArray[i].actitud
        });
      }
      loadImagenes(['../img/alineacion/clase.png', '../img/alineacion/actitud.png'], function () {
        ths.stage.update();
      });
    }
    ths.botonAsignar.addClass("noClick");

  },
  crearGrupo(id, atributos) {
    var ths = this;
    this.botonAsignar.removeClass('noClick');

    var oX = this.canvasAncho / this.posX * 0.5;
    var oY = this.canvasAlto / this.posY * 0.5;
    //IF CRIATURA YA EXISTE
    for (var i = 0; i < this.criaturas.length; i++) {
      if (id === this.criaturas[i].id) {

        var contenedor1 = this.rects["pos" + (this.gridX * 5 + this.gridY)];
        var criat1 = contenedor1.getChildByName("criatura");
        var criat2 = this.criaturas[i];
        var contenedor2 = criat2.parent;

        var pX = (contenedor1.i - contenedor2.i) * (this.canvasAncho / this.posX);
        var pY = (contenedor1.j - contenedor2.j) * (this.canvasAlto / this.posY);
        contenedor1.addChild(criat2);

        this.movimientoAnimation(criat2, criat2.x - pX, criat2.y - pY, oX, oY, function () {
          if (criat1) {
            contenedor2.addChild(criat1);
            ths.movimientoAnimation(criat1, oX + pX, oY + pY, oX, oY, function () { });
          }
        });
        return;
      }
    }

    var criatura = getObjById(ths.obj, id);

    if (typeof criatura !== 'undefined') {

      var contenedor = ths.rects["pos" + (ths.gridX * 5 + ths.gridY)];
      var criat = contenedor.getChildByName("criatura");
      if (criat !== null) {
        criat.x = oX;
        criat.y = oY;
        ths.movimientoAnimation(criat, criat.x, criat.y, ths.selectX, ths.selectY, function () {
          contenedor.removeChild(criat);
          ths.quitarCriaturaId(criat.id);
          if (!contenedor.getChildByName("criatura")) {
            add();
          }
        });

      } else {
        if (ths.criaturas.length < 5) {
          add();
        } else {
          error("no puedes añadir más de 5 criaturas!");
        }
      }
      function add() {
        var grupo = ths.grupo(criatura, id, atributos);
        ths.criaturas.push(grupo);
        grupo.visible = false;
        contenedor.addChild(grupo);
        ths.movimientoAnimation(grupo, ths.selectX, ths.selectY, oX, oY, function () { });
      }
    }
  },
  grupo(criatura, id, atributos) {
    var ths = this;
    var grupo = new createjs.Container();

    var raza = atributos.raza = criatura.raza;
    var clase = atributos.clase;
    var actitud = atributos.actitud;

    var image1 = new Image();
    image1.src = '../img/alineacion/clase.png';

    var imgClase = new createjs.Bitmap(image1);
    imgClase = ths.claseImg(imgClase, atributos);
    imgClase.scaleX = ths.scale;
    imgClase.scaleY = ths.scale;
    imgClase.x = -150 * imgClase.scaleX;
    imgClase.y = -150 * imgClase.scaleY;
    imgClase.name = 'imgClase';

    var image2 = new Image();
    image2.src = '../img/alineacion/actitud.png';

    var imgActitud = new createjs.Bitmap(image2);
    imgActitud = ths.actitudImg(imgActitud, actitud);
    imgActitud.scaleX = ths.scale;
    imgActitud.scaleY = ths.scale;
    imgActitud.x = -50 * imgActitud.scaleX;
    imgActitud.y = -50 * imgActitud.scaleY;
    imgActitud.name = 'imgActitud';

    var text = new createjs.Text(ths.textoAlineacion(id), "16px Calibri", 'black');
    text.x = 0;
    text.y = 80 * ths.scale;
    text.textBaseline = "alphabetic";
    text.name = "text";

    grupo.id = id;
    grupo.name = "criatura";
    grupo.cursor = "pointer";

    (grupo as any).actitud = actitud;
    (grupo as any).clase = clase;
    (grupo as any).raza = raza;
    (grupo as any).nombre = getNombre(criatura);

    grupo.addChild(imgClase);
    grupo.addChild(imgActitud);
    grupo.addChild(text);

    return grupo;
  },
  claseImg(img, atributos) {
    var x = 0, y = 0;

    var raza = atributos.raza;
    var clase = atributos.clase;

    if (raza === "duende")
      raza = "goblin";

    if (raza === 'humano') {
      y = 0;
    } else if (raza === 'goblin') {
      y = 300;
    }

    if (clase === 'barbaro') {
      x = 0;
    } else if (clase === 'arquero') {
      x = 300;
    } else if (clase === 'mago') {
      x = 600;
    }

    img.sourceRect = {
      x: x,
      y: y,
      width: 300,
      height: 300
    };
    return img;
  },
  actitudImg(img, actitud) {

    if (actitud === 'cauto') {
      img.sourceRect = {
        x: 0,
        y: 0,
        width: 30,
        height: 30
      };
    } else if (actitud === 'moderado') {
      img.sourceRect = {
        x: 30,
        y: 0,
        width: 30,
        height: 30
      };
    } else if (actitud === 'agresivo') {
      img.sourceRect = {
        x: 60,
        y: 0,
        width: 30,
        height: 30
      };
    }
    return img;
  },
  textoAlineacion(id) {
    for (var i = 0; i < this.obj.length; i++) {
      if (this.obj[i].id === id) {
        var apodo = getApodo(this.obj[i]);
        if (apodo !== "") {
          return apodo;
        }
        var array = this.obj[i].nombre.split(" ");
        return array[0][0] + ". " + array[1];
      }
    }
    return "";
  },
  async asignarAlineacion() {
    var ths = this;

    const alineacion: any[] = [];
    for (var i = 0; i < this.criaturas.length; i++) {
      var x = this.criaturas[i].parent.i;
      var y = this.criaturas[i].parent.j;

      var id = this.criaturas[i].id;
      var posicion = x * 5 + y;

      if (posicion >= 0 && posicion < 15) {

        var clase = this.criaturas[i].clase;
        var actitud = this.criaturas[i].actitud;
        alineacion.push({
          id: id,
          posicion: posicion,
          clase: clase,
          actitud: actitud
        });
      }
    }

    let alin;
    if (this.alineacion === "alin") {
      alin = JSON.stringify(alineacion);

      const response = await axios.post(API_URL + "/alineacion/asignar", {
        alineacion: alin
      });
      const data = response.data;

      if(data){
        error(response);
        return;
      }

      global[ths.alineacion] = alineacion;
      confirmacion("guardado correctamente");
      ths.botonAsignar.removeClass("noClick");

    } else if (this.alineacion === "alinAcad") {

      alin = JSON.stringify(alineacion);

      const response = await axios.post(API_URL + "/alineacion/asignarAcademia", {
        alineacion: alin
      });
      const data = response.data;

      if(data){
        error(data);
        return;
      }

      global[ths.alineacion] = alineacion;
      //cargar(pestanaAcademia('academiaAlineacion'));
    }
  },
  quitarCriaturaId(id) {
    for (var i = 0; i < this.criaturas.length; i++) {
      if (this.criaturas[i].id === id) {
        this.criaturas = this.criaturas.slice(0, i).concat(this.criaturas.slice(i + 1, this.criaturas.length));
        return;
      }
    }
  },
  quitarCriaturaPosicion(i) {
    this.criaturas = this.criaturas.slice(0, i).concat(this.criaturas.slice(i + 1, this.criaturas.length));
  },
  movimientoAnimation(elem, inicialX, inicialY, terminoX, terminoY, callback) {
    const stage = this.stage;

    var dist = Math.sqrt(Math.pow(inicialX - terminoX, 2) + Math.pow(inicialY - terminoY, 2));
    var tiempo = Math.floor(dist / 75) + 1;

    var variacionX = (inicialX - terminoX) / tiempo;
    var variacionY = (inicialY - terminoY) / tiempo;

    elem.x = inicialX;
    elem.y = inicialY;
    elem.visible = true;
    stage.update();

    var intervaloDrag = setInterval(function () {
      inicialX = inicialX - variacionX;
      inicialY = inicialY - variacionY;

      elem.x = inicialX;
      elem.y = inicialY;

      stage.update();
      tiempo--;
      if (tiempo === 0) {
        callback();
        clearTimeout(intervaloDrag);
      }
    }, 50);
  },
  comprobarHueco(img) {
    for (var i = 0; i < this.criaturas.length; i++) {
      if (this.criaturas[i].i === img.i && this.criaturas[i].j === img.j) {
        this.criaturas[i].remove();
        this.stage.update();
      }
    }
  },
  externalEvents() {
    var ths = this;

    this.actitudSelect.on("change click", function () {
      var actitud = $(this).val();
      var grupo = ths.seleccion;
      grupo.actitud = actitud;
      var img = grupo.getChildByName('imgActitud');
      img = ths.actitudImg(img, actitud);
      ths.stage.update();
      ths.botonAsignar.removeClass('noClick');
    });

    this.claseSelect.on("change click", function () {
      var clase = $(this).val();
      var grupo = ths.seleccion;
      grupo.clase = clase;
      var img = grupo.getChildByName('imgClase');
      var atributos = {
        raza: grupo.raza,
        clase: grupo.clase
      };
      img = ths.claseImg(img, atributos);
      ths.stage.update();
      ths.botonAsignar.removeClass('noClick');
    });
  },
  unActive() {
    var ths = this;
    if (ths.activo !== null) {
      var none = createjs.Graphics.getRGB(0, 0, 0, 0.01);
      var rect = ths.activo.getChildByName("rect");
      rect.graphics.clear().beginFill(none);
      ths.drawRect(rect);
      ths.activo = null;
      ths.stage.update();
      ths.lista.removeClass("swipRight");
    }
  },
  unSelect() {
    var ths = this;
    ths.oval.parent.removeChild(ths.oval);
    ths.stage.update();
    ths.atributos.removeClass("swipRight");
  }
};
