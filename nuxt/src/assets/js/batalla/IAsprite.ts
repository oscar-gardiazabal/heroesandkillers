import { org } from "@/assets/js/ajax";

const animation = {
  stats: null as any,
  grupo: null as any,
  criat: null as any,
  stage: null as any,
  grupos: null as any,
  z() {
    const stage = this.stage;
    const grupo = this.grupo;
    const stats = this.stats;

    try {
      stage.addChildAt(grupo, stats.z);
    } catch (e) { }
  },
  efecto() {
    const activeNames: Record<string, boolean> = {};
    if (Array.isArray(this.stats.efecto)) {
      for (var i = 0; i < this.stats.efecto.length; i++) {
        const eff = this.stats.efecto[i];
        if (!eff || !eff.efecto) continue;
        activeNames[eff.efecto] = true;
        this.efectoAnimado(eff.efecto, eff.rgEfecto);
      }
    }
    const allEffects = ["fuego", "hielo", "rayo", "veneno", "piedra", "naturaleza"];
    for (var j = 0; j < allEffects.length; j++) {
      const effName = allEffects[j];
      if (!activeNames[effName] && this.grupo) {
        const child = this.grupo.getChildByName(effName);
        if (child) this.grupo.removeChild(child);
      }
    }
  },
  sprite() {
    const grupo = this.grupo;
    const stats = this.stats;
    const sprite = grupo && grupo.getChildByName('sprite');
    if (!sprite || !stats || !stats.sprite) return;

    const curAnim = sprite.currentAnimation || "";
    const nextPrefix = stats.sprite.slice(0, 4);
    const curPrefix = curAnim.slice(0, 4);

    if (nextPrefix !== "muer" && (curPrefix === "golp" || curPrefix === "espe") && !sprite.paused && nextPrefix === "para") {
      return;
    }

    if (curAnim !== stats.sprite) {
      sprite.gotoAndPlay(stats.sprite);
    }
  },
  estado() {
    if (this.stats.estado === 'golpe') {
      if (this.criat.clase === 'arquero' || this.criat.clase === 'mago' || this.criat.clase === 'healer') {
        var objRef = this.stats.objetivoProyectil != null ? this.stats.objetivoProyectil : this.stats.objetivo;
        var objetivo: any = null;
        if (objRef && typeof objRef === 'object' && typeof objRef.x === 'number') {
          objetivo = objRef;
        } else if (objRef && this.grupos) {
          objetivo = this.grupos[objRef];
          if (this.criat) this.criat._ultimoObjetivo = objRef;
        }
        if (!objetivo) return;

        if (this.criat.clase === 'arquero') {
          this.animacionFlecha(this.grupo.x, this.grupo.y, objetivo.x, objetivo.y);

        } else if (this.criat.clase === 'mago') {
          this.animacionMagia(this.grupo.x, this.grupo.y, objetivo.x, objetivo.y);

        } else if (this.criat.clase === 'healer') {
          this.animacionMagiaHealer(this.grupo.x, this.grupo.y, objetivo.x, objetivo.y);
        }

      }
    } else if (this.stats.estado === 'iniEspecial') {
      if (this.criat.clase === 'arquero') {
        var espRef = this.stats.objetivo || this.stats.objetivoProyectil || (this.criat && this.criat._ultimoObjetivo);
        var espObjetivo = espRef && this.grupos && this.grupos[espRef];
        if (espObjetivo) {
          this.flechaBack(espObjetivo.x, espObjetivo.y);
        } else {
          var dir = (this.stats.sprite || '').slice(4);
          var dx = dir.indexOf('Der') !== -1 ? 100 : dir.indexOf('Izq') !== -1 ? -100 : 0;
          var dy = dir.indexOf('Aba') !== -1 ? 100 : dir.indexOf('Arr') !== -1 ? -100 : 0;
          this.flechaBack(this.grupo.x + dx, this.grupo.y + dy);
        }

      } else if (this.criat.clase === 'healer') {
        this.curar();
      }

    } else if (this.stats.estado === 'finEspecial') {

      if (this.criat.clase === 'barbaro') {
        this.finSalto();

      } else if (this.criat.clase === 'mago') {
        this.nova();

      } else if (this.criat.clase === 'paladin') {
        this.empuje();

      } else if (this.criat.clase === 'shinobi') {
        this.rueda();
      }
    }
  },
  x() {
    const stats = this.stats;
    if (!stats) return;
    this.grupo.x = stats.x;
  },
  y() {
    const stats = this.stats;
    if (!stats) return;
    this.grupo.y = stats.y;
  },
  vida() {
    var subgrupo = this.grupo && this.grupo.getChildByName('subgrupo');
    if (!subgrupo) return;
    if (this.stats.vida > 0) {
      subgrupo.visible = true;
      var maxVida = (this.criat && this.criat.vida) || this.stats.vida || 100;
      var ratio = Math.max(0, Math.min(1, this.stats.vida / maxVida));
      var width = ratio * 50;
      var color = ratio > 0.5 ? "#2ecc71" : ratio > 0.25 ? "#f1c40f" : "#e74c3c";
      var rect = subgrupo.getChildByName('rect');
      rect && rect.graphics.clear().beginFill(color).drawRect(-25, -50, width, 6);
    } else {
      subgrupo.visible = false;
    }
  },
  golpe() {
    var maxGolpe = (this.criat && this.criat.golpeMax) || 25;
    var px = Math.max(12, Math.min(24, Math.round((this.stats.golpe / maxGolpe) * 20)));
    var tm = "bold " + px + "px Arial";
    var golpe1 = new createjs.Text(this.stats.golpe, tm, "black");
    var golpe2 = new createjs.Text(this.stats.golpe, tm, "red");
    golpe1.x = 1;
    golpe1.y = -49;
    golpe2.y = -50;
    this.grupo.addChild(golpe1);
    this.grupo.addChild(golpe2);

    const fn = function () {
      if (createjs.Ticker.getPaused()) return;
      golpe1.y -= 2;
      golpe1.alpha -= 0.045;

      golpe2.y -= 2;
      golpe2.alpha -= 0.045;

      if (golpe2.alpha <= 0) {
        createjs.Ticker.removeEventListener("tick", fn);
        if (golpe1.parent) golpe1.parent.removeChild(golpe1);
        if (golpe2.parent) golpe2.parent.removeChild(golpe2);
      }
    };
    createjs.Ticker.addEventListener("tick", fn);
  },
  magia() {
    var maxGolpe = (this.criat && this.criat.golpeMax) || 25;
    var px = Math.max(12, Math.min(24, Math.round((this.stats.magia / maxGolpe) * 20)));
    var tm = "bold " + px + "px Arial";
    var golpe1 = new createjs.Text(this.stats.magia, tm, "black");
    var golpe2 = new createjs.Text(this.stats.magia, tm, "blue");
    golpe1.x = 1;
    golpe1.y = -49;
    golpe2.y = -50;
    this.grupo.addChild(golpe1);
    this.grupo.addChild(golpe2);

    const fn = function () {
      if (createjs.Ticker.getPaused()) return;
      golpe1.y -= 2;
      golpe1.alpha -= 0.045;

      golpe2.y -= 2;
      golpe2.alpha -= 0.045;

      if (golpe2.alpha <= 0) {
        createjs.Ticker.removeEventListener("tick", fn);
        if (golpe1.parent) golpe1.parent.removeChild(golpe1);
        if (golpe2.parent) golpe2.parent.removeChild(golpe2);
      }
    };
    createjs.Ticker.addEventListener("tick", fn);
  },
  cura() {
    var maxCura = (this.criat && this.criat.curaMax) || 25;
    var px = Math.max(12, Math.min(24, Math.round((this.stats.cura / maxCura) * 20)));
    var tm = "bold " + px + "px Arial";
    var cura1 = new createjs.Text(this.stats.cura, tm, "black");
    var cura2 = new createjs.Text(this.stats.cura, tm, "green");
    cura1.x = 1;
    cura1.y = -49;
    cura2.y = -50;
    this.grupo.addChild(cura1);
    this.grupo.addChild(cura2);

    const fn = function () {
      if (createjs.Ticker.getPaused()) return;
      cura1.y -= 2;
      cura1.alpha -= 0.045;

      cura2.y -= 2;
      cura2.alpha -= 0.045;

      if (cura2.alpha <= 0) {
        createjs.Ticker.removeEventListener("tick", fn);
        if (cura1.parent) cura1.parent.removeChild(cura1);
        if (cura2.parent) cura2.parent.removeChild(cura2);
      }
    };
    createjs.Ticker.addEventListener("tick", fn);
  },
  animacionFlecha(inicialX, inicialY, terminoX, terminoY) {
    const stage = this.stage;
    var flechaImg = new Image();
    flechaImg.src = org + 'img/canvas/flecha.png';

    var rad = Math.atan2(terminoY - inicialY, terminoX - inicialX);
    var theta = (180 / Math.PI) * rad;
    var startX = inicialX + Math.cos(rad) * 14;
    var startY = inicialY - 4 + Math.sin(rad) * 14;
    var endY = terminoY - 4;

    var flecha = new createjs.Bitmap(flechaImg);
    flecha.regX = 14;
    flecha.regY = 1.5;
    flecha.scaleX = 1.3;
    flecha.scaleY = 1.6;
    flecha.rotation = theta;
    flecha.x = startX;
    flecha.y = startY;

    stage.addChild(flecha);

    var distancia = distanciaRel({ x: startX, y: startY }, { x: terminoX, y: endY });
    var velocidad = (this.criat && this.criat.velocidadProyectil) || 30;
    var tiempo = Math.max(1, Math.floor(distancia / velocidad));

    var variacionX = (startX - terminoX) / tiempo;
    var variacionY = (startY - endY) / tiempo;

    const fn = function () {
      if (createjs.Ticker.getPaused()) return;
      startX = startX - variacionX;
      startY = startY - variacionY;

      flecha.x = startX;
      flecha.y = startY;

      tiempo--;
      if (tiempo <= 0) {
        createjs.Ticker.removeEventListener("tick", fn);
        stage.removeChild(flecha);
      }
    };
    createjs.Ticker.addEventListener("tick", fn);
  },
  animacionMagia(inicialX, inicialY, terminoX, terminoY) {
    const stage = this.stage;
    var theta = (180 / Math.PI) * Math.atan2(terminoY - inicialY, terminoX - inicialX);

    var image = new Image();
    image.src = org + "img/canvas/magiaFuego.png";
    var Animaciones = {
      images: [image],
      frames: {
        width: 12.5,
        height: 25,
        regX: 12.5,
        regY: 15
      },
      animations: {
        animation: [0, 3]
      }
    };

    var sprite = new createjs.SpriteSheet(Animaciones);
    var magia = new createjs.BitmapAnimation(sprite);
    magia.rotation = theta - 90;
    magia.x = inicialX;
    magia.y = inicialY - 20;

    magia.currentFrame = 0;
    magia.gotoAndPlay("animation");
    stage.addChild(magia);

    var distancia = distanciaRel({ x: inicialX, y: inicialY }, { x: terminoX, y: terminoY });

    var velocidad = (this.criat && this.criat.velocidadProyectil) || 15;
    var tiempo = Math.max(1, Math.floor(distancia / velocidad));

    var variacionX = (inicialX - terminoX) / tiempo;
    var variacionY = (inicialY - terminoY) / tiempo;

    const fn = function () {
      if (createjs.Ticker.getPaused()) return;
      inicialX = inicialX - variacionX;
      inicialY = inicialY - variacionY;

      magia.x = inicialX;
      magia.y = inicialY - 20;

      tiempo--;
      if (tiempo === 1) {
        animation.explosionMagia(terminoX, terminoY - 20);
      } else if (tiempo <= 0) {
        createjs.Ticker.removeEventListener("tick", fn);
        stage.removeChild(magia);
      }
    };
    createjs.Ticker.addEventListener("tick", fn);
  },
  animacionMagiaHealer(inicialX, inicialY, terminoX, terminoY) {
    const stage = this.stage;

    var magia = new createjs.Shape()
    magia.graphics.beginStroke("rgba(0,100,0,1)").beginFill("rgba(150,255,150,0.5)").drawCircle(0, 0, 5);
    magia.x = inicialX;
    magia.y = inicialY - 20;
    stage.addChild(magia);

    var distancia = distanciaRel({ x: inicialX, y: inicialY }, { x: terminoX, y: terminoY });

    var velocidad = (this.criat && this.criat.velocidadProyectil) || 15;
    var tiempo = Math.max(1, Math.floor(distancia / velocidad));

    var variacionX = (inicialX - terminoX) / tiempo;
    var variacionY = (inicialY - terminoY) / tiempo;

    const fn = function () {
      if (createjs.Ticker.getPaused()) return;
      inicialX = inicialX - variacionX;
      inicialY = inicialY - variacionY;

      magia.x = inicialX;
      magia.y = inicialY - 20;

      tiempo--;
      if (tiempo === 1) {
        animation.explosionMagia(terminoX, terminoY - 20);
      } else if (tiempo <= 0) {
        createjs.Ticker.removeEventListener("tick", fn);
        stage.removeChild(magia);
      }
    };
    createjs.Ticker.addEventListener("tick", fn);
  },
  efectoAnimado(efecto, rgEfecto) {
    var grupo = this.grupo;
    if (grupo.getChildByName(efecto) === null) {

      var image = new Image();
      image.src = org + "img/canvas/efecto" + efecto + ".png";

      var Animaciones = {
        images: [image],
        frames: {
          width: 40,
          height: 70,
          regX: 20,
          regY: 35
        },
        animations: {
          animation: [0, 2]
        }
      };

      var sprite = new createjs.SpriteSheet(Animaciones);
      var anim = new createjs.BitmapAnimation(sprite);

      anim.currentFrame = 0;
      anim.gotoAndPlay("animation");
      anim.name = efecto;
      anim.y = 0;

      grupo.addChild(anim);

      let ttl = Math.max(8, (rgEfecto || 20) * 2);
      const fn = function () {
        if (createjs.Ticker.getPaused()) return;
        ttl--;
        if (ttl <= 0 || !anim.parent) {
          createjs.Ticker.removeEventListener("tick", fn);
          if (anim.parent) grupo.removeChild(anim);
        }
      };
      createjs.Ticker.addEventListener("tick", fn);
    }
  },
  explosionMagia(x, y) {
    const stage = this.stage;

    var image = new Image();
    image.src = org + "img/canvas/explosionMagia.png";

    var Animaciones = {
      images: [image],
      frames: {
        width: 100,
        height: 60,
        regX: 50,
        regY: 30
      },
      animations: {
        animation: [0, 8]
      }
    };

    var sprite = new createjs.SpriteSheet(Animaciones);
    var anim = new createjs.BitmapAnimation(sprite);

    anim.currentFrame = 0;
    anim.gotoAndPlay("animation");
    anim.name = 'electricidad';
    anim.x = x;
    anim.y = y;

    stage.addChild(anim);
    anim.addEventListener("animationend", function () {
      stage.removeChild(anim);
    });
  },
  finSalto() {
    var grupo = this.grupo;
    var image = new Image();
    image.src = org + "img/canvas/finSalto.png";

    var Animaciones = {
      images: [image],
      frames: {
        width: 100,
        height: 60,
        regX: 50,
        regY: 30
      },
      animations: {
        animation: [0, 5]
      }
    };

    var sprite = new createjs.SpriteSheet(Animaciones);
    var anim = new createjs.BitmapAnimation(sprite);

    anim.currentFrame = 0;
    anim.gotoAndPlay("animation");
    anim.name = 'finSalto';
    anim.y = 10;

    grupo.addChild(anim);
    anim.addEventListener("animationend", function () {
      grupo.removeChild(anim);
    });
  },
  nova() {
    var grupo = this.grupo;
    var elemento = "";
    if (typeof grupo.elemento !== 'undefined') {
      elemento = grupo.elemento;
    }

    var image = new Image();
    image.src = org + "img/canvas/nova" + elemento + ".png";

    var Animaciones = {
      images: [image],
      frames: {
        width: 100,
        height: 60,
        regX: 50,
        regY: 30
      },
      animations: {
        animation: [0, 5]
      }
    };

    var sprite = new createjs.SpriteSheet(Animaciones);
    var anim = new createjs.BitmapAnimation(sprite);

    anim.currentFrame = 0;
    anim.gotoAndPlay("animation");
    anim.name = 'finSalto';
    anim.y = 5;

    grupo.addChild(anim);
    anim.addEventListener("animationend", function () {
      grupo.removeChild(anim);
    });
  },
  curar() {
    var grupo = this.grupo;
    var image = new Image();
    image.src = org + "img/canvas/curar.png";

    var Animaciones = {
      images: [image],
      frames: {
        width: 40,
        height: 75,
        regX: 20,
        regY: 10
      },
      animations: {
        animation: [0, 5]
      }
    };

    var sprite = new createjs.SpriteSheet(Animaciones);
    var anim = new createjs.BitmapAnimation(sprite);

    anim.name = 'curar';
    anim.y = -70;
    grupo.addChild(anim);

    setTimeout(function () {
      anim.currentFrame = 0;
      anim.gotoAndPlay("animation");
    }, 500);

    anim.addEventListener("animationend", function () {
      grupo.removeChild(anim);
    });
  },
  flechaBack(objetivoX, objetivoY) {
    var grupo = this.grupo;
    var theta = (180 / Math.PI) * Math.atan2(objetivoY - grupo.y, objetivoX - grupo.x) - 90;

    var image = new Image();
    image.src = org + "img/canvas/flechaBack.png";

    var Animaciones = {
      images: [image],
      frames: {
        width: 40,
        height: 150,
        regX: 20,
        regY: 10
      },
      animations: {
        animation: [0, 7]
      }
    };

    var sprite = new createjs.SpriteSheet(Animaciones);
    var anim = new createjs.BitmapAnimation(sprite);

    anim.name = 'flechaBack';
    anim.y = 10;
    anim.rotation = theta;

    grupo.addChild(anim);

    setTimeout(function () {
      anim.currentFrame = 0;
      anim.gotoAndPlay("animation");
    }, 500);

    anim.addEventListener("animationend", function () {
      grupo.removeChild(anim);
    });
  },
  empuje() {
    const stage = this.stage;
    const grupo = this.grupo;
    if (!stage || !grupo) return;

    const ring = new createjs.Shape();
    ring.x = grupo.x;
    ring.y = grupo.y;
    stage.addChild(ring);

    let tick = 0;
    const fn = function () {
      if (createjs.Ticker.getPaused()) return;
      tick++;
      const p = tick / 14;
      const r = 18 + p * 82;
      const alpha = Math.max(0, 1 - p);
      ring.graphics
        .clear()
        .setStrokeStyle(4 * (1 - p * 0.6))
        .beginStroke("rgba(255, 213, 107, " + alpha + ")")
        .beginFill("rgba(255, 200, 74, " + alpha * 0.22 + ")")
        .drawCircle(0, 0, r);
      if (tick >= 14) {
        createjs.Ticker.removeEventListener("tick", fn);
        stage.removeChild(ring);
      }
    };
    createjs.Ticker.addEventListener("tick", fn);
  },
  rueda() {
    const stage = this.stage;
    const grupo = this.grupo;
    if (!stage || !grupo) return;

    const slash = new createjs.Shape();
    slash.x = grupo.x;
    slash.y = grupo.y - 8;
    stage.addChild(slash);

    let tick = 0;
    const fn = function () {
      if (createjs.Ticker.getPaused()) return;
      tick++;
      const p = tick / 12;
      const r = 24 + p * 54;
      const alpha = Math.max(0, 1 - p);
      slash.rotation = tick * 36;
      slash.graphics
        .clear()
        .setStrokeStyle(4)
        .beginStroke("rgba(235, 87, 87, " + alpha + ")")
        .arc(0, 0, r, 0, Math.PI * 0.85)
        .endStroke()
        .beginStroke("rgba(255, 230, 150, " + alpha + ")")
        .arc(0, 0, r * 0.78, Math.PI, Math.PI * 1.85);
      if (tick >= 12) {
        createjs.Ticker.removeEventListener("tick", fn);
        stage.removeChild(slash);
      }
    };
    createjs.Ticker.addEventListener("tick", fn);
  },
  distancia(inicialX, inicialY, terminoX, terminoY) {
    return Math.sqrt(Math.pow(Math.abs(terminoX - inicialX), 2) + Math.pow(Math.abs(terminoY - inicialY), 2));
  },
  fin() {

  }
};

export function IAsprite(stats, grupos, criaturas, stage) {
  console.log("IAsprite", stats.id);

  // if (typeof stats.alert != 'undefined') {
  //     alert(stats.alert);
  // }
  // if (typeof stats.alert2 != 'undefined') {
  //     alert(stats.alert2);
  // }
  // if (typeof stats.alert3 != 'undefined') {
  //     alert(stats.alert3);
  // }

  if (!stats.id) return;

  animation.stats = stats;
  animation.grupos = grupos;
  animation.grupo = grupos[stats.id];
  animation.criat = criaturas[stats.id];
  animation.stage = stage;

  for (var name in stats) {
    if (name == "id" || name == "objetivo" || name == "objetivoProyectil" || name == "vel") continue;

    if (!animation[name]) {
      console.warn("!animation[name]", name);
      continue;
    }

    animation[name]();
  }
}

export function IAfin(stats, grupos, criaturas, stage) {
  animation.stats = stats;
  animation.grupos = grupos;
  animation.grupo = grupos[stats.id];
  animation.criat = criaturas[stats.id];
  animation.stage = stage;

  const subgrupo = animation.grupo && animation.grupo.getChildByName('subgrupo');
  const sprite = animation.grupo && animation.grupo.getChildByName('sprite');
  const curAnim = sprite && sprite.currentAnimation;
  if (animation.grupo && subgrupo && !subgrupo.visible && (!curAnim || curAnim.slice(0, 4) !== "muer")) {
    stats.sprite = "muerAba";
    animation["sprite"]();
  }
}

function distanciaRel(objetivo, yo) {
  var distancia = Math.sqrt(Math.pow(Math.abs(objetivo.x - yo.x), 2) + Math.pow(Math.abs(objetivo.y - yo.y), 2));
  return distancia;
}