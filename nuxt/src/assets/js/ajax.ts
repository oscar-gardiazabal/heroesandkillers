import * as $ from 'jquery';

import axios from "@/libraries/axios";
import routes from "@/assets/js/routes";
import { reloadTablas, ordenarTablas, aviso } from "@/assets/js/common";
import { API_URL } from "@/assets/js/utils";

if ("undefined" != typeof window) window.global = global;

export let batallaINFO;

export var org = "/";

var servidor = API_URL || "http://api.hak.abc";
export var url = servidor + "/game/";

export async function getLiga(division) {
  const global = globalStore.global;

  const perfilDivision = global.perfil && global.perfil.division && global.perfil.division.division

  if (perfilDivision != division) {
    const req = API_URL + "/getLiga?division=" + division;
    const response = await axios.get(req);
    return response.data;
  }

  //load own liga
  return global.liga
}

export async function getMensajesPrensa(division: number) {
  const req = API_URL + "/mensajes/prensa?division=" + division;
  const response = await axios.get(req);
  return response.data;
}

export async function getCalendarioDivision(division: number) {
  if (!division) return;
  const req = API_URL + "/calendario/getCalendarioDivision?division=" + division;
  const response = await axios.get(req);
  return response.data;
}

export async function enviarMensajePrensa(ths) {
  const req = API_URL + "/enviarMensajePrensa";
  await axios.post(req, { mensaje: ths.mensaje });
  ths.mostrarPrensa(ths.division);
}

export async function setMapa(mapa, back) {
  const global = globalStore.global;

  const req = API_URL + "/setMapa=";
  await axios.post(req, {
    division: global.division,
    mapa: JSON.stringify(mapa),
    back: JSON.stringify(back)
  });
}

export async function getPerfil() {
  const global = globalStore.global;

  const req = API_URL + "/getPerfil";
  const response = await axios.get(req);
  global.perfil = response.data;
  return response.data;
}

// var gameURL = "/game/";
export function load(hash?, callback?) {
  if (!hash) {
    hash = location.hash.split("#")[1];
  }
  console.log("load() " + hash);

  if (!hash) {
    console.log("!location.hash");
    //location.href = gameURL;

  } else {
    if (!routes[hash]) {
      console.log("error route = " + hash);
      return;
    }
    console.log("routes[parts[1] = " + routes[hash])
    //        var url = "http://" + document.domain + "/hak_static/" + routes[hash];
    var url = org + routes[hash];
    $("#contenidos").load(url, function () {
      if (callback) {
        callback();
      }
    });
  }
}

if (process.client) {
  window.onload = load;
  $(window).on('hashchange', function () {
    var hash = location.hash.split("#")[1];
    load(hash);
  });
}

export function cargar(pagina?, id?) {
  console.log("pagina = " + pagina + " " + id);
  if (!pagina) {
    pagina = location.hash.split("#").pop();
    if (!pagina) {
      pagina = "mapa";
    }
  }

  if (!id) { //"#contenidos"        
    //        location.href = gameURL + "#" + pagina;
    location.hash = pagina;

  } else {
    console.log(pagina)
    $(id).load(org + routes[pagina]);
    ordenarCarga();
  }
}

async function getJson(json) {
  const global = globalStore.global;

  const req = API_URL + "/get" + json.charAt(0).toUpperCase() + json.slice(1);
  const response = await axios.get(req);
  global[json] = JSON.parse(response.data);
  return response.data;
}

export async function asignarApodo(id, apodo, pagina) {
  const req = API_URL + "/asignarApodo";
  const response = await axios.post(req, { id: id, apodo: apodo });
  getJson(pagina);
  $('#divApodo').dialog('close');
  return response.data;
}

export function getMiBatalla() {
  const global = globalStore.global;

  var calDiv = global.calendarioDivision;

  var batalla = "";
  for (let i = 0; i < calDiv.length; i++) {
    if (calDiv[i].calculos == 0) {
      break;
    }

    if (calDiv[i].calculos > 0) {
      if (calDiv[i].eqLocId == global.perfil.id) { //==
        batalla = calDiv[i];
      } else if (calDiv[i].eqVisId == global.perfil.id) { //==
        batalla = calDiv[i];
      }
    }
  }

  if (batalla == "") {
    aviso("no hay batallas por mostrar");
    return;
  }

  // batallaINFO = batalla;
  // cargar("batallas");
  return batalla;
}

export async function getBatallaVisible(batalla) {
  if (!batalla) {
    const req = API_URL + "/getBatalla";
    const response = await axios.get(req);
    return response.data;

  } else if (batalla.tipo != "juvenil") {
    const req = API_URL + "/getBatalla?id=" + batalla.id;
    const response = await axios.get(req);
    return response.data;

  } else {
    const req = API_URL + "/getBatalla?id=" + batalla.id;
    const response = await axios.get(req);
    const visible = response.data;

    if (!visible.alinLoc || !visible.alinVis) return false;

    return visible;
  }
}

export function getProximaBatalla() {
  const global = globalStore.global;

  const calDiv = global.calendarioDivision;
  if (!calDiv) return;

  let batalla = null;
  for (var i = 0; i < calDiv.length; i++) {
    if (typeof calDiv[i].resultado === 'undefined') {
      if (calDiv[i].eqLocId == global.perfil.id) { //==
        batalla = calDiv[i];
        break;
      } else if (calDiv[i].eqVisId == global.perfil.id) { //==
        batalla = calDiv[i];
        break;
      }
    }
  }

  return batalla;
}

export async function getEquipoAcademia() {
  const global = globalStore.global;

  if (global.equipoAcademia) return;

  const req = API_URL + "/getEquipoAcademia";
  const response = await axios.get(req);
  const data = response.data;

  global.equipoAcademia = data;
  return data;
}

function ordenarCarga() {
  reloadTablas();
  ordenarTablas();
}