import * as dynamoose from "dynamoose";
import UsuarioModel, { Usuario } from "@/models/usuario";
import BatallaModel, { Batalla } from "@/models/batalla";
import { batchDeleteChunked } from "@/models/types";
import LZString from "lz-string";

import { asignarMuertes, destapar } from "@/services/criaturas";
import { setPremioBatalla } from "@/services/mensaje";

import {
  getUsuariosDivision,
  ordenarPosiciones,
  rellenarUsuarios,
  loadUsuarioPosicion,
  copaLiga,
  repararUsuarios
} from "@/services/usuario";

import {
  posicionAbsoluta,
  divisionAbsoluta,
  subDivisionRelativa,
  subDivisionesAnteriores
} from "@/services/division";


const criatLiga = 10;

export function getLastBattleDate(now = new Date()): Date {
  const candidate = new Date(now.getTime());
  candidate.setHours(17, 0, 0, 0);
  if (candidate.getTime() > now.getTime()) {
    candidate.setDate(candidate.getDate() - 1);
  }
  while (candidate.getDay() === 5 || candidate.getDay() === 1) {
    candidate.setDate(candidate.getDate() - 1);
  }
  return candidate;
}

function advanceBattleDays(date: Date, steps: number): void {
  for (let i = 0; i < steps; i++) {
    if (date.getDay() === 4 || date.getDay() === 0) {
      date.setDate(date.getDate() + 2);
    } else {
      date.setDate(date.getDate() + 1);
    }
  }
}

export async function claimBattleForCalculation(id: string): Promise<boolean> {
  try {
    await BatallaModel.update(
      { id },
      { calculos: -2 },
      { condition: new dynamoose.Condition().where("calculos").eq(0) } as any
    );
    return true;
  } catch (_) {
    return false;
  }
}

export async function releaseBattleCalculationLock(id: string): Promise<void> {
  try {
    await BatallaModel.update(
      { id },
      { calculos: 0 },
      { condition: new dynamoose.Condition().where("calculos").eq(-2) } as any
    );
  } catch (_) {}
}

// todas las jornadas de la division
export async function crearBatallasCalendario(
  division: number,
  startNextMatchday = false
): Promise<boolean> {
  await eliminarBatallasCalendario(division);
  await vaciarResultadosDivision(division);

  const inicioDate = getLastBattleDate();
  if (startNextMatchday) {
    advanceBattleDays(inicioDate, 1);
  }
  const inicio = inicioDate.getTime();

  let grupo = await getUsuariosDivision(division);
  if (!grupo || !grupo.length) return false;

  if (grupo.length < 10) {
    await rellenarUsuarios(divisionAbsoluta(division));
    grupo = await getUsuariosDivision(division);
  }
  if (grupo.length < 10) return false;

  const promises: Promise<any>[] = [];

  for (let i = 0; i < 9; i++) {
    promises.push(crearBatallaCalendario("liga", division, grupo[rotar(0, i)].id, grupo[9].id, inicio, i));
    promises.push(crearBatallaCalendario("liga", division, grupo[rotar(1, i)].id, grupo[rotar(8, i)].id, inicio, i));
    promises.push(crearBatallaCalendario("liga", division, grupo[rotar(2, i)].id, grupo[rotar(7, i)].id, inicio, i));
    promises.push(crearBatallaCalendario("liga", division, grupo[rotar(3, i)].id, grupo[rotar(6, i)].id, inicio, i));
    promises.push(crearBatallaCalendario("liga", division, grupo[rotar(4, i)].id, grupo[rotar(5, i)].id, inicio, i));
  }

  await Promise.all(promises);
  await ordenarPosiciones(division);
  return true;
}


// todas las jornadas de la division
export async function crearBatallasAcademia(division: number): Promise<boolean> {
  const batallas = await BatallaModel.scan({
    division,
    tipo: "academia"
  }).attributes(["id"]).all().exec();

  if (batallas && batallas.length) {
    const batallasIds = batallas.map((b: any) => b.id).filter(Boolean);
    await batchDeleteChunked(BatallaModel, batallasIds);
  }

  const inicio = getLastBattleDate().getTime();

  let grupo = await getUsuariosDivision(division);
  if (!grupo || !grupo.length) return false;

  if (grupo.length < 10) {
    await rellenarUsuarios(divisionAbsoluta(division));
    grupo = await getUsuariosDivision(division);
  }
  if (grupo.length < 10) return false;

  const promises: Promise<any>[] = [];

  for (let i = 0; i < 5; i++) {
    promises.push(crearBatallaAcademia(division, grupo[rotar(0, i)].id, grupo[9].id, inicio, i));
    promises.push(crearBatallaAcademia(division, grupo[rotar(1, i)].id, grupo[rotar(8, i)].id, inicio, i));
    promises.push(crearBatallaAcademia(division, grupo[rotar(2, i)].id, grupo[rotar(7, i)].id, inicio, i));
    promises.push(crearBatallaAcademia(division, grupo[rotar(3, i)].id, grupo[rotar(6, i)].id, inicio, i));
    promises.push(crearBatallaAcademia(division, grupo[rotar(4, i)].id, grupo[rotar(5, i)].id, inicio, i));
  }

  await Promise.all(promises);
  return true;
}

async function eliminarBatallasCalendario(division: number): Promise<any> {
  const batallas = await BatallaModel.scan({ division }).attributes(["id", "tipo"]).all().exec();
  if (!batallas || !batallas.length) return;

  const batallasIds = batallas
    .filter((b: any) => b && b.tipo !== "academia")
    .map((b: any) => b.id)
    .filter(Boolean);
  if (!batallasIds.length) return;

  await batchDeleteChunked(BatallaModel, batallasIds);
}

async function vaciarResultadosDivision(division: number): Promise<any> {
  const usuarios = await UsuarioModel.scan({ division }).attributes(["id"]).all().exec();
  const promises: Promise<any>[] = [];
  for (const usuario of usuarios || []) {
    promises.push(UsuarioModel.update({ id: usuario.id }, { puntos: "0,0-0" }));
  }
  await Promise.all(promises);
}

function rotar(numero: number, operacion: number): number {
  let rotar = numero + operacion;

  if (rotar < 0) {
    rotar = rotar + (criatLiga - 1);
  }
  if (rotar >= criatLiga - 1) {
    rotar = rotar - (criatLiga - 1);
  }

  return rotar;
}

async function crearBatallaDia(tipo: string, division: number, usuario1: string, usuario2: string, dia: number): Promise<Batalla> {
  const batallaDoc = await BatallaModel.create({
    tipo,
    division,
    eqLocId: usuario1,
    eqVisId: usuario2,
    fecha: Math.floor(dia),
    calculos: 0,
  });
  return batallaDoc.toJSON() as Batalla;
}

async function crearBatallaCalendario(tipo: string, division: number, usuario1: string, usuario2: string, inicio: number, jornada: number): Promise<void> {
  if (!usuario1 || !usuario2) throw "!usuario1 || !usuario2";
  if ("string" != typeof usuario1 || "string" != typeof usuario2)
    throw '"string" != typeof usuario1 || "string" != typeof usuario2';

  const now = (new Date()).getTime();

  const batalla = {
    tipo,
    division,
    calculos: 0
  } as Batalla;
  const batalla2 = {
    tipo,
    division,
    calculos: 0
  } as Batalla;

  if (jornada % 2 == 0) {
    batalla.eqLocId = usuario1;
    batalla.eqVisId = usuario2;
    batalla2.eqLocId = usuario2;
    batalla2.eqVisId = usuario1;

  } else {
    batalla.eqLocId = usuario2;
    batalla.eqVisId = usuario1;
    batalla2.eqLocId = usuario1;
    batalla2.eqVisId = usuario2;
  }

  const date = new Date(inicio);
  date.setHours(17, 0, 0, 0);

  advanceBattleDays(date, jornada);

  const fecha1 = Math.floor(date.getTime() / 1000);
  batalla.fecha = fecha1;
  if (jornada > 0 && now > date.getTime()) {
    batalla.resultado = await resultadoRandom(batalla);
    batalla.calculos = -1;
  }

  advanceBattleDays(date, 9);

  const fecha2 = Math.floor(date.getTime() / 1000);
  batalla2.fecha = fecha2;
  if (now > date.getTime()) {
    const resultado = await resultadoRandom(batalla2);
    batalla2.resultado = resultado;
    batalla2.calculos = -1;
  }

  console.log("BatallaModel.create(batalla)");
  const promises: any[] = [];
  promises.push(BatallaModel.create(batalla));
  promises.push(BatallaModel.create(batalla2));
  await Promise.all(promises)
}

async function resultadoRandom(batalla: Batalla): Promise<string> {
  const usuarioLocalDoc = await UsuarioModel.get(batalla.eqLocId);
  const usuarioVisitanteDoc = await UsuarioModel.get(batalla.eqVisId);
  if (!usuarioLocalDoc || !usuarioVisitanteDoc) {
    return "5-0";
  }
  const usuarioLocal = usuarioLocalDoc.toJSON();
  const usuarioVisitante = usuarioVisitanteDoc.toJSON();

  let resultado1 = Math.floor(Math.random() * 5);
  let resultado2 = Math.floor(Math.random() * 5);

  let puntosLocal = Number((usuarioLocal.puntos || "0,0-0").split(",")[0]) || 0;
  let puntosVisitante = Number((usuarioVisitante.puntos || "0,0-0").split(",")[0]) || 0;

  if (resultado1 > resultado2) {
    resultado1 = 5;
    puntosLocal++;
  } else {
    resultado2 = 5;
    if (resultado1 === 5) {
      resultado1 = 4;
    }
    puntosVisitante++;
  }

  if (batalla.tipo === "liga") {
    const promises: Promise<any>[] = [];

    const resultadosLocal = ((usuarioLocal.puntos || "0,0-0").split(",")[1] || "0-0").split("-");
    const resLoc1 = (Number(resultadosLocal[0]) || 0) + resultado1;
    const resLoc2 = (Number(resultadosLocal[1]) || 0) + resultado2;
    const puntosLoc = puntosLocal + "," + resLoc1 + "-" + resLoc2;
    promises.push(UsuarioModel.update({ id: usuarioLocal.id }, { puntos: puntosLoc }));

    const resultadosVisitante = ((usuarioVisitante.puntos || "0,0-0").split(",")[1] || "0-0").split("-");
    const resVis1 = (Number(resultadosVisitante[0]) || 0) + resultado2;
    const resVis2 = (Number(resultadosVisitante[1]) || 0) + resultado1;
    const puntosVis = puntosVisitante + "," + resVis1 + "-" + resVis2;
    promises.push(UsuarioModel.update({ id: usuarioVisitante.id }, { puntos: puntosVis }));

    await Promise.all(promises);
  }

  return resultado1 + "-" + resultado2;
}

async function crearBatallaAcademia(division: number, usuario1: string, usuario2: string, inicio: number, jornada: number): Promise<void> {
  const now = (new Date()).getTime();

  const batalla = {
    tipo: "academia",
    division,
    calculos: 0
  } as Batalla

  if (jornada % 2 == 0) {
    batalla.eqLocId = usuario1;
    batalla.eqVisId = usuario2;

  } else {
    batalla.eqLocId = usuario2;
    batalla.eqVisId = usuario1;
  }

  const date = new Date(inicio);
  date.setHours(17, 0, 0, 0);
  date.setDate(date.getDate() + (7 * jornada));

  batalla.fecha = Math.floor(date.getTime() / 1000);

  if (jornada > 0 && now > date.getTime()) {
    batalla.resultado = await resultadoRandom(batalla);
    batalla.calculos = -1;
  }

  console.log("crearBatallaAcademia create", batalla)
  await BatallaModel.create(batalla);
  console.log("crearBatallaAcademia create done")
}

export async function crearBatallasRepesca(division: number): Promise<boolean> {
  const dia = await getLastDiaBatalla(division);
  const d1 = dia > 0 ? new Date(dia * 1000) : getLastBattleDate();
  d1.setHours(17, 0, 0, 0);
  advanceBattleDays(d1, 1);
  const dia1 = Math.floor(d1.getTime() / 1000);

  const d2 = new Date(d1.getTime());
  advanceBattleDays(d2, 1);
  const dia2 = Math.floor(d2.getTime() / 1000);

  const posicion = posicionAbsoluta(division, 2);
  const divAbsoluta = divisionAbsoluta(division);
  const divRelativa = subDivisionRelativa(division);
  const nuevaSuvDiv = (divRelativa - 1) * 3 + subDivisionesAnteriores(divAbsoluta + 1) + 1;

  const oponente = posicionAbsoluta(nuevaSuvDiv, 7);
  const oponente2 = posicionAbsoluta(nuevaSuvDiv + 1, 7);
  const oponente3 = posicionAbsoluta(nuevaSuvDiv + 2, 7);

  const usuario1 = await loadUsuarioPosicion(posicion);
  const usuario2 = await loadUsuarioPosicion(oponente);
  const usuario3 = await loadUsuarioPosicion(oponente2);
  const usuario4 = await loadUsuarioPosicion(oponente3);

  if (!usuario2 && !usuario3 && !usuario4) {
    return false;
  }

  const promises: Promise<any>[] = [];

  if (usuario1 && usuario4) {
    promises.push(crearBatallaDia("repesca", division, usuario1.id, usuario4.id, dia1));
  }
  if (usuario2 && usuario3) {
    promises.push(crearBatallaDia("repesca", division, usuario2.id, usuario3.id, dia1));
  }
  if (usuario3 && usuario1) {
    promises.push(crearBatallaDia("repesca", division, usuario3.id, usuario1.id, dia2));
  }
  if (usuario4 && usuario2) {
    promises.push(crearBatallaDia("repesca", division, usuario4.id, usuario2.id, dia2));
  }

  if (!promises.length) {
    return false;
  }

  await Promise.all(promises);
  return true;
}

async function getLastDiaBatalla(division: number): Promise<number> {
  const batallas = await BatallaModel.scan({ division, tipo: "liga" }).attributes(["fecha"]).all().exec();
  if (!batallas || !batallas.length) return 0;
  const fechas = batallas.map((b: any) => Number(b.fecha) || 0);
  return Math.max(...fechas);
}

export async function getBatallasDivision(division: number): Promise<Batalla[]> {
  const batallas: any[] = ((await BatallaModel.scan({ division }).all().exec()) || []).filter(
    (b: any) => b && b.tipo !== "academia"
  );

  if (!batallas.length) {
    const created = await checkCalendarioMapa(division);
    if (!created) return [];
    const createdBatallas: any[] = ((await BatallaModel.scan({ division }).all().exec()) || []).filter(
      (b: any) => b && b.tipo !== "academia"
    );
    return createdBatallas.sort((a, b) => a.fecha - b.fecha);
  }

  return batallas.sort((a, b) => a.fecha - b.fecha);
}

export async function checkCalendarioMapa(division: number): Promise<boolean> {
  const count = await getCountMapa(division);
  if (!count) {
    return await crearBatallasCalendario(division, false);
  }

  const all = ((await BatallaModel.scan({ division }).attributes(["calculos", "fecha", "tipo"]).all().exec()) || []).filter(
    (b: any) => b && b.tipo !== "academia"
  );
  const nowSec = Math.floor(Date.now() / 1000);
  const hasFutureOrUncalculated = all.some((b: any) => !b.calculos || Number(b.fecha || 0) > nowSec);
  if (!hasFutureOrUncalculated) {
    await copaLiga(division);
    const hasRepesca = all.some((b: any) => b.tipo === "repesca");
    if (!hasRepesca) {
      const createdRepesca = await crearBatallasRepesca(division);
      if (createdRepesca) return true;
    }
    return await crearBatallasCalendario(division, true);
  }

  return false;
}

async function getCountMapa(division: number): Promise<number> {
  const all = ((await BatallaModel.scan({ division }).attributes(["tipo"]).all().exec()) || []).filter(
    (b: any) => b && b.tipo !== "academia"
  );
  return all.length;
}

export async function getBatallasUsuario(division: number, usuarioId: string): Promise<Batalla[]> {
  const [locales, visitantes] = await Promise.all([
    BatallaModel.query({ eqLocId: usuarioId }).all().exec() as Promise<any[]>,
    BatallaModel.query({ eqVisId: usuarioId }).all().exec() as Promise<any[]>,
  ]);

  const byId = new Map<string, Batalla>();
  for (const item of [...(locales || []), ...(visitantes || [])]) {
    if (!item || !item.id || byId.has(item.id)) continue;
    if (Number(item.division) !== Number(division)) continue;
    if (item.tipo !== "liga") continue;
    byId.set(item.id, typeof item.toJSON === "function" ? item.toJSON() : item);
  }

  const batallas = Array.from(byId.values()).sort(
    (a, b) => Number(a.fecha || 0) - Number(b.fecha || 0)
  );

  if (!batallas.length) {
    await repararUsuarios(division);
  }

  return batallas;
}

type EstadisticasType = { resultado: string, muertes: string, batalla: any[] };
export async function setResultadoBatalla(id: string, estadisticas: EstadisticasType, alinLoc?: string, alinVis?: string): Promise<Batalla> {
  const resultado = estadisticas.resultado;
  const payload = {
    resultado,
    muertes: estadisticas.muertes,
    batallaCompressed: LZString.compressToBase64(JSON.stringify(estadisticas.batalla))
  };
  const updateData: any = {
    calculos: 1,
    resultado,
    res: JSON.stringify(payload)
  };
  if (alinLoc) updateData.alinLoc = alinLoc;
  if (alinVis) updateData.alinVis = alinVis;

  await BatallaModel.update({ id }, updateData);

  const batallaDoc = await BatallaModel.get(id);
  const batalla: Batalla = batallaDoc.toJSON() as any;

  if ("academia" !== batalla.tipo) {
    await asignarResultados(batalla, resultado);
    await asignarMuertes(estadisticas.muertes);
  } else {
    const local = batalla.alinLoc ? JSON.parse(batalla.alinLoc) : [];
    const visitante = batalla.alinVis ? JSON.parse(batalla.alinVis) : [];
    await destapar(local, visitante);
    await asignarMuertes(estadisticas.muertes);
  }

  return batalla;
}

export async function asignarResultados(batalla: Batalla, resultado: string) {
  const arrayResultado = (resultado || "0-0").split("-");
  const premio = Math.round(100 / (batalla.division || 1));

  const resultado1 = Number(arrayResultado[0]) || 0;
  const resultado2 = Number(arrayResultado[1]) || 0;

  const [localDoc, visitanteDoc] = await Promise.all([
    UsuarioModel.get(batalla.eqLocId),
    UsuarioModel.get(batalla.eqVisId),
  ]);
  if (!localDoc || !visitanteDoc) return;

  const local: Usuario = localDoc.toJSON() as any;
  const visitante: Usuario = visitanteDoc.toJSON() as any;

  let p1 = 0;
  let p2 = 0;

  if (resultado1 > resultado2) {
    p1 = 1;
    const oroLocal = Number(local.oro) || 0;
    await UsuarioModel.update({ id: local.id }, { oro: oroLocal + premio + 50 });
    await setPremioBatalla(local.id, visitante.username || "rival", premio);
  } else if (resultado2 > resultado1) {
    p2 = 1;
    const oroVisitante = Number(visitante.oro) || 0;
    await UsuarioModel.update({ id: visitante.id }, { oro: oroVisitante + premio + 50 });
    await setPremioBatalla(visitante.id, local.username || "rival", premio);
  }

  if (batalla.tipo === "liga") {
    const puntosLocArr = (local.puntos || "0,0-0").split(",");
    const puntosLoc = Number(puntosLocArr[0]) || 0;
    const ratioLoc = (puntosLocArr[1] || "0-0").split("-");
    const puntosLocNew = (puntosLoc + p1) + "," + ((Number(ratioLoc[0]) || 0) + resultado1) + "-" + ((Number(ratioLoc[1]) || 0) + resultado2);
    await UsuarioModel.update({ id: local.id }, { puntos: puntosLocNew });

    const puntosVisArr = (visitante.puntos || "0,0-0").split(",");
    const puntosVis = Number(puntosVisArr[0]) || 0;
    const ratioVis = (puntosVisArr[1] || "0-0").split("-");
    const puntosVisNew = (puntosVis + p2) + "," + ((Number(ratioVis[0]) || 0) + resultado2) + "-" + ((Number(ratioVis[1]) || 0) + resultado1);
    await UsuarioModel.update({ id: visitante.id }, { puntos: puntosVisNew });
  }
}

/** Rebuilds league standings (`puntos` and `posicion`) from calculated league battles. */
export async function recalcularPuntosDivision(division: number): Promise<void> {
  const [usuarios, batallas] = await Promise.all([
    getUsuariosDivision(division),
    BatallaModel.scan({ division, tipo: "liga" }).all().exec() as Promise<any[]>,
  ]);

  const stats = new Map<string, { puntos: number; bajas: number; muertes: number }>();
  for (const usuario of usuarios) {
    stats.set(usuario.id, { puntos: 0, bajas: 0, muertes: 0 });
  }

  for (const batalla of batallas) {
    if (!batalla.calculos || !batalla.resultado) continue;
    const parts = String(batalla.resultado).split("-");
    const r1 = Number(parts[0]) || 0;
    const r2 = Number(parts[1]) || 0;

    const loc = stats.get(batalla.eqLocId);
    if (loc) {
      if (r1 > r2) loc.puntos += 1;
      loc.bajas += r1;
      loc.muertes += r2;
    }

    const vis = stats.get(batalla.eqVisId);
    if (vis) {
      if (r2 > r1) vis.puntos += 1;
      vis.bajas += r2;
      vis.muertes += r1;
    }
  }

  const updates: Promise<any>[] = [];
  for (const [id, s] of stats.entries()) {
    updates.push(UsuarioModel.update({ id }, { puntos: `${s.puntos},${s.bajas}-${s.muertes}` }));
  }
  await Promise.all(updates);
  await ordenarPosiciones(division);
}