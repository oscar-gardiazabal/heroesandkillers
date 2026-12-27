import * as $ from 'jquery';
import axios from "@/libraries/axios";

import { API_URL } from "@/assets/js/utils";
import { cargarPerfil, confirmacion } from "@/assets/js/common";
import { setProximaBatalla } from "@/assets/js/base";
import { cargar, load, getProximaBatalla } from "@/assets/js/ajax";



export default {
  async login(key1, key2) {
    const res = await axios.post(API_URL + "/logMovil", {
      key1: key1,
      key2: key2
    });

    const response = res.data;

    if (response.indexOf("incorrecto") > -1) {
      var err = "ajax login error: " + response;
      console.log(err);
      $("#log").text(err);
      localStorage.removeItem("Gusuario");
      await axios.post(API_URL + "/logout");
      return;
    }

    $("#log").text("ajax login success");
    await loadLoginResponse(response);

    localStorage.setItem("Gusuario", key1);
    localStorage.setItem("Gpass", key2);

    load();
  }
}

export async function loadLoginResponse(response) {
  //console.log(response);
  if (response === "error") {
    $("#log").text("unknown server error");
    console.log(response);
  } else if (response === "incorrecto") {
    $("#log").text("incorrect password");
    $("#pantalla").load("../pages/login.html");
    confirmacion("usuario o password incorrecto");
    console.log(response);
  } else {
    await cargarAll(response);
  }
}

async function cargarAll(response) {
  const global = globalStore.global;

  $("#log").text("loading user data");

  var all;
  try {
    all = JSON.parse(response);
    console.log(all);
  } catch (e) {
    $("body").html(response);
    return;
  }

  global.divisiones = all.divisiones;
  global.perfil = JSON.parse(all.perfil);
  global.liga = JSON.parse(all.liga);
  global.calendario = JSON.parse(all.calendario);
  global.calendarioDivision = JSON.parse(all.calendarioDivision);
  global.equipo = JSON.parse(all.equipo);
  global.equipoAcademia = JSON.parse(all.equipoAcademia);
  globalPerfil();

  console.log(global);

  cargarPerfil();
  //load();
  loadJuego();

  var batalla = getProximaBatalla();
  if (batalla) {
    setProximaBatalla(batalla);
  }
}

function globalPerfil() {
  const global = globalStore.global;

  global.edificios =
    typeof global.perfil.cons === "undefined"
      ? {}
      : JSON.parse(global.perfil.cons);
  global.entreno =
    typeof global.perfil.entreno === "undefined"
      ? {}
      : JSON.parse(global.perfil.entreno);
  global.mapa =
    typeof global.perfil.division.mapa === "undefined"
      ? {}
      : JSON.parse(global.perfil.division.mapa);
  global.alin =
    typeof global.perfil.alin === "undefined"
      ? {}
      : JSON.parse(global.perfil.alin);
  global.mazmorras =
    typeof global.perfil.pujas === "undefined"
      ? {}
      : JSON.parse(global.perfil.pujas);
}

function loadJuego() {
  //                $("#log").text("load game");
  //                mostrarMapa();
  $("#log").text("loading user preferences");
  //cargarPerfil();
  $("#log").text("loading map screen");
  cargar();
  $("#log").text("showing game");
  $("#pantalla").css("display", "none");
  $("#iframe").css("display", "none");
  $("#log").text("game loaded");
}