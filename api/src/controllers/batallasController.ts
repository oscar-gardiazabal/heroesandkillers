import express from 'express';

import { scan } from '@/controllers';

import UsuarioModel from "@/models/usuario";
import BatallaModel, { Batalla } from "@/models/batalla";

import { usuarioDivision } from "@/services/division";
import { ensureUsuarioId } from "@/services/usuario";
import { guardarEquipo } from "@/services/criaturas";
import { setResultadoBatalla, crearBatallasAcademia } from "@/services/batalla";
import { calcularBatalla1 } from "@/services/batallaCalculo";

const router = express.Router();

router.get("/", async function (req, res) {
  const batallas = await scan(BatallaModel, req);
  res.send(batallas);
});

router.get("/batallasCalculo", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  if (!usuarioId) return res.status(400).end("!usuarioId");

  console.log("UsuarioModel.get", usuarioId);
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  const usuario = usuarioDoc.toJSON();

  const division = usuario.division;

  if (!division) {
    // return res.status(400).end("!division");
    res.end();
    return;
  }

  const today = (new Date()).getTime() / 1000;

  //LIGA con misma DIVISION
  console.log("BatallaModel.scan");
  let batallas = await BatallaModel.scan({
    calculos: 0,
    division,
    fecha: { lt: today }
  }).exec() as any as Batalla[];

  // if (!batallas.length) {//ACADEMIA con DIVISION diferente            
  //   peticion = "FROM Batalla WHERE division = (SELECT min(division) FROM Batalla WHERE tipo = 'liga' AND calculos = 0 AND division <> :division AND fecha <= :today)"
  //     + " AND tipo = 'liga' AND calculos = 0 AND fecha <= :today";
  //   query = session.createQuery(peticion);
  //   query.setParameter("division", division);
  //   query.setParameter("today", today);
  //   batallas = query.setMaxResults(5).list();
  // }

  // if (!batallas.length) {//LIGA cualquiera
  //   peticion = "FROM Batalla WHERE division = (SELECT min(division) FROM Batalla WHERE tipo = 'liga' AND calculos = 0 AND fecha <= :today)"
  //     + " AND tipo = 'liga' AND calculos = 0 AND fecha <= :today";
  //   query = session.createQuery(peticion);
  //   query.setParameter("today", today);
  //   batallas = query.setMaxResults(5).list();
  // }

  // if (!batallas.length) {//cualquiera DENUNCIADA
  //   peticion = "FROM Batalla WHERE division = (SELECT min(division) FROM Batalla WHERE den > 0 AND calculos < 5)"
  //     + " AND den > 0 AND calculos < 5";
  //   batallas = session.createQuery(peticion).setMaxResults(5).list();
  // }

  // if (!batallas.length) {//ACADEMIA con cualquier DIVISION
  //   const cal = Calendar.getInstance();
  //   cal.add(Calendar.HOUR_OF_DAY, -2);
  //   const fecha = (cal.getTimeInMillis() / 1000);

  //   peticion = "FROM Batalla WHERE division = (SELECT min(division) FROM Batalla WHERE tipo = 'academia' AND calculos = 0 AND fecha <= :fecha)"
  //     + " AND tipo = 'academia' AND calculos = 0 AND fecha <= :fecha";
  //   query = session.createQuery(peticion);
  //   query.setParameter("fecha", fecha);
  //   batallas = query.setMaxResults(5).list();
  // }

  let error = false;
  for (const batalla of batallas) {
    if (!batalla.eqLocId || !batalla.eqVisId) continue;
    if (batalla.calculos) continue;

    const alinLoc = await guardarEquipo(batalla.eqLocId, batalla.tipo);
    batalla.alinLoc = JSON.stringify(alinLoc);

    const alinVis = await guardarEquipo(batalla.eqVisId, batalla.tipo);
    batalla.alinVis = JSON.stringify(alinVis);
    // update(batalla);

    console.log("BatallaModel.update", batalla);
    await BatallaModel.update({
      id: batalla.id,
      alinLoc: batalla.alinLoc,
      alinVis: batalla.alinVis
    })

    // //hide options to make anonimous
    // batalla.division = null;
    // batalla.eqLocId = null;
    // batalla.eqVisId = null;
  }

  if (error) {
    console.log("error: perdida de usuarios ( batalla.getEqLoc() || batalla.getEqVis() == null ). Las batallas han sido eliminadas.");
    throw new Error("error: perdida de usuarios ( batalla.getEqLoc() || batalla.getEqVis() == null ). Las batallas han sido eliminadas.");
  }

  res.send(batallas);
});

router.get("/academia", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  let batallas = await getBatallasUsuario(usuarioId, { tipo: "academia" })

  if (!batallas.length) {
    const division = await usuarioDivision(usuarioId);
    await crearBatallasAcademia(division);
    batallas = await getBatallasUsuario(usuarioId, { tipo: "academia" })
  }

  res.send(batallas);
});

router.get("/calcular/:batallaId", async function (req, res) {
  const batallaId = req.params.batallaId;

  const batallaDoc = await BatallaModel.get(batallaId);
  if (!batallaDoc) return res.status(404).end("!batalla");
  const batalla: Batalla = batallaDoc.toJSON() as any;

  if (batalla.calculos && batalla.calculos > 0 && batalla.res) {
    return res.send(batalla);
  }

  if (!batalla.alinLoc) {
    const alinLoc = await guardarEquipo(batalla.eqLocId, batalla.tipo as any);
    batalla.alinLoc = JSON.stringify(alinLoc);
  }
  if (!batalla.alinVis) {
    const alinVis = await guardarEquipo(batalla.eqVisId, batalla.tipo as any);
    batalla.alinVis = JSON.stringify(alinVis);
  }

  const result = await calcularBatalla1(batalla);
  const resultadoBatalla = await setResultadoBatalla(batallaId, result, batalla.alinLoc, batalla.alinVis);

  res.send(resultadoBatalla);
});

router.get("/:batallaId", async function (req, res) {
  const batallaId = req.params.batallaId;
  const batallaDoc = await BatallaModel.get(batallaId);
  if (!batallaDoc) return res.status(404).end("!batalla");
  res.send(batallaDoc.toJSON());
});

export default router

async function getBatallasUsuario(usuarioId: string, query): Promise<Batalla[]> {
  const [locales, visitantes] = await Promise.all([
    BatallaModel.query({ eqLocId: usuarioId }).exec() as Promise<any[]>,
    BatallaModel.query({ eqVisId: usuarioId }).exec() as Promise<any[]>,
  ]);

  const byId = new Map<string, Batalla>();
  for (const item of [...(locales || []), ...(visitantes || [])]) {
    if (!item || !item.id || byId.has(item.id)) continue;
    if (query && query.tipo && item.tipo !== query.tipo) continue;
    byId.set(item.id, item);
  }
  return Array.from(byId.values());
}