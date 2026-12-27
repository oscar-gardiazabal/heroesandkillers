<template>
  <div>
    <div id="wrapper">

      <div id="handler">
        <div id="mapaCanvasInner"></div>
        <div id="contenidos"></div>
      </div>
    </div>

    <div id="error" class="dialog">
      <div id="mensajeError"></div>
    </div>

    <div id="aviso" class="dialog">
      <div id="mensajeAviso"></div>
    </div>

    <div id="confirmacion">
      <div id="mensajeConfirmacion"></div>
    </div>

    <div id="divApodo" class="dialog">
      apodo anterior: <span id="apodoAnterior"></span> <br /><br />

      <input style="width: 150px" type="text" id="nuevoApodo" />

      <button id="botonApodo">apodar</button>
    </div>

    <!-- <div id="pantalla"></div> -->
  </div>
</template>

<script lang="ts">
import * as $ from "jquery";
import Vue from "vue";

import global from "@/assets/js/global";
import { confirmacion } from "@/assets/js/common";
import ajax_mob from "@/assets/js/ajax_mob";

export default Vue.extend({
  name: "Index",
  data() {
    return {
      menu: false,
    };
  },
});

// <link rel="stylesheet" href="../styles/adapt/master.css">
// <link rel="stylesheet" href="../js/jquery-ui-1.10.2/themes/base/jquery-ui.min.css">
// <link rel='stylesheet' href='../styles/common.css'>
// <link rel='stylesheet' href='../styles/index_mob.css'>
// <link rel='stylesheet' href='../styles/images.css'>
// <script type="text/javascript" src='../styles/images.js'>

$("#pantalla").height($(document).height());
$("#pantalla div").css(
  "margin-top",
  ($(document).height() - $("#pantalla div").height()) / 2
);
$("#pantalla").css("display", "inherit");
$("#pantalla").load("../pages/carga_mob.html");

//var o = "../";
var gameURL = "/hakMovil/assets/";

// if (!window.org) {
//   window.org = "../";
// }

window.onerror = function (message, url, linenumber) {
  //                alert("JavaScript error: " + message + " on line " + linenumber + " for " + url);
  console.log(
    "JavaScript error: " + message + " on line " + linenumber + " for " + url
  );
};

// require.config({
//   waitSeconds: 0, //prevent timeout by requirejs
//   paths: {
//     jquery: org + 'js/jquery-1.11.0.min', //jquery.mobile.events.min.js calls this (prevent bug)
//   }
// });

// var commons = [
//   org + "js/easeljs_Touch.js",
//   org + "js/common.js",
//   org + "js/base.js",
//   org + "js/ajax.js",
//   org + "js/ajax_mob.js",
//   //
//   org + "js/Filter.js",
//   org + "js/ColorFilter.js",
//   org + "js/FilteredSprite.js",
//   //
//   org + "js/plugins/jquery.ba-outside-events.min.js",
//   org + "js/plugins/jquery.sortElements.js",
//   //
//   org + "js/crearBatallas.js",
//   org + "js/batalla/IA/IA.js",
// ];

var global = {};

var local = "http://localhost/";
//  var servidor = "http://www.heroesandkillers.com/";
var servidor = "http://api.hak.abc";

var url = servidor + "/game/";
var conectado = false;
var petAjax = [];

//    $(document).ready(function () {
console.log("conectando a " + url + " ...");

conexionEstablecida();

//FOOTER HIDE WIDTH
$("footer").css("left", -($("footer > div").width() + 1) + "px");

function conexionEstablecida() {
  const Gusuario = localStorage.getItem("Gusuario");
  const Gpass = localStorage.getItem("Gpass");

  if (conectado === false) {
    if (!Gusuario || !lang) {
      console.log("no estás conectado");
    } else {
      confirmacion("modo sin conexión");
      // sinConexion();
    }
  } else {
    if (!Gusuario) {
      $("#pantalla").load("../pages/login.html");
    } else {
      console.log("Gusuario = " + Gusuario);
      ajax_mob.login(Gusuario, Gpass);
    }
  }
}

// function sinConexion() {
//   global.perfil = Gperfil;
//   global.liga = typeof Gliga === "undefined" ? {} : Gliga;
//   global.calendario = typeof Gcalendario === "undefined" ? {} : Gcalendario;
//   global.calendarioDivision =
//     typeof GcalendarioDivision === "undefined" ? {} : GcalendarioDivision;
//   global.equipo = typeof Gequipo === "undefined" ? {} : Gequipo;
//   global.equipoAcademia =
//     typeof GequipoAcademia === "undefined" ? {} : GequipoAcademia;
//   globalPerfil();
//   loadJuego();
// }

///////////////////////////////////////////////////////////////////////

var baseEvents = {
  x: 0,
  left: 0,
  e() {
    console.log("events");
    $("#sinConexion").on("click", function () {
      for (var i = 0; i < petAjax.length; i++) {
        petAjax[i].abort();
      }
    });
    //            $("#iconoMensajes").on("click", function () {
    //                cargar("mensajes");
    //            });
    //            $("#iconoEstadisticas").on("click", function () {
    //                cargar('estadisticas');
    //            });
    $("#iconoMapa").on("click", function () {
      cargar("mapa");
    });
    //                    $("#iconoConstruccion").on("click", function() {
    //                        cargar('construccion');
    //                    });
    $("#iconoEquipo").on("click", function () {
      console.log("equipo");
      cargar("equipo");
    });
    $("#iconoAcademia").on("click", function () {
      cargar("academia");
    });
    $("#iconoEntreno").on("click", function () {
      cargar("entreno");
    });
    $("#iconoAlineacion").on("click", function () {
      cargar("alineacion");
    });
    $("#iconoBatallas").on("click", function () {
      getMiBatalla();
    });
    $("#iconoMazmorras").on("click", function () {
      cargar("mazmorras");
    });
    $("#iconoContacto").on("click", function () {
      global.contactoId = global.perfil.id;
      cargar("contacto");
    });

    //footer
    hideFooterEvent();

    //no scalable page not prevented delay touch here
    $("footer").on("mousedown touchstart", function (e) {
      //console.log(e)
      var originX = event(e).pageX;
      var originY = event(e).pageY;

      $(document).on("mousemove.footer touchmove.footer", function (e) {
        var x = event(e).pageX - originX;
        var y = event(e).pageY - originY;

        //console.log("mousemove touchmove " + event(e).pageX + " - " + originX + " ," + event(e).pageY + " - " + originY);
        if (x > 50 && Math.abs(x) > Math.abs(y)) {
          $("footer").addClass("show");
          $(document).off(".footer");
          hideFooterEvent();
        }
      });

      $(document).one("mouseup touchend", function (e) {
        $(document).off(".footer");
      });
    });

    function event(e) {
      if (
        e.originalEvent &&
        e.originalEvent.touches &&
        e.originalEvent.touches.length
      ) {
        return e.originalEvent.touches[0];
      }
      return e;
    }
  },
};

function hideFooterEvent() {
  console.log("hideFooterEvent()");
  clearTimeout(window.hideFooterTimeout);
  $(document).off(".hideFooterEvent");

  window.hideFooterTimeout = setTimeout(function () {
    $(document).one("mousedown.hideFooterEvent", function () {
      $(document).one("mouseup.hideFooterEvent", function () {
        $(document).off(".hideFooterEvent");
        $("footer").removeClass("show");
      });
    });
  }, 1); //w8 swipe
}

var stopPropagation = false;
if (document.readyState == "complete") {
  windowLoad();
}
$(document).ready(function () {
  windowLoad();
});

function windowLoad() {
  console.log("windowLoad()");
  baseEvents.e();
}
</script>