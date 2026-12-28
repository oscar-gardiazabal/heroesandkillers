import express from 'express';

import { scan } from '@/controllers';

import UsuarioModel from "@/models/usuario";
import BatallaModel, { Batalla } from "@/models/batalla";

import { usuarioDivision } from "@/services/division";
import { ensureUsuarioId, ordenarPosiciones } from "@/services/usuario";
import { guardarEquipo } from "@/services/criaturas";
import {
  setResultadoBatalla,
  crearBatallasAcademia,
  claimBattleForCalculation,
  releaseBattleCalculationLock,
} from "@/services/batalla";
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

  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) return res.status(404).end("!usuario");
  const usuario = usuarioDoc.toJSON();

  const division = usuario.division;
  if (!division) {
    return res.send([]);
  }

  const today = Math.floor(Date.now() / 1000);
  const batallas = ((await BatallaModel.scan({
    calculos: 0,
    division,
    fecha: { le: today }
  }).all().exec()) || []) as any as Batalla[];

  for (const batalla of batallas) {
    if (!batalla.eqLocId || !batalla.eqVisId) continue;
    if (batalla.calculos) continue;

    if (!batalla.alinLoc) {
      const alinLoc = await guardarEquipo(batalla.eqLocId, batalla.tipo);
      batalla.alinLoc = JSON.stringify(alinLoc);
    }
    if (!batalla.alinVis) {
      const alinVis = await guardarEquipo(batalla.eqVisId, batalla.tipo);
      batalla.alinVis = JSON.stringify(alinVis);
    }

    await BatallaModel.update(
      { id: batalla.id },
      {
        alinLoc: batalla.alinLoc,
        alinVis: batalla.alinVis,
      }
    );
  }

  res.send(batallas);
});

router.get("/academia", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  let batallas = await getBatallasUsuario(usuarioId, { tipo: "academia" });

  if (!batallas.length) {
    const division = await usuarioDivision(usuarioId);
    const existingDivCount = await BatallaModel.scan({ division, tipo: "academia" }).count().exec();
    if (!existingDivCount.count) {
      await crearBatallasAcademia(division);
    }
    batallas = await getBatallasUsuario(usuarioId, { tipo: "academia" });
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

  const nowSec = Math.floor(Date.now() / 1000);
  if (Number(batalla.fecha || 0) > nowSec) {
    return res.status(400).send("La batalla aún no se ha disputado");
  }

  const claimed = await claimBattleForCalculation(batallaId);
  if (!claimed) {
    const latestDoc = await BatallaModel.get(batallaId);
    return res.send(latestDoc ? latestDoc.toJSON() : batalla);
  }

  try {
    if (!batalla.alinLoc) {
      const alinLoc = await guardarEquipo(batalla.eqLocId, batalla.tipo);
      batalla.alinLoc = JSON.stringify(alinLoc);
    }
    if (!batalla.alinVis) {
      const alinVis = await guardarEquipo(batalla.eqVisId, batalla.tipo);
      batalla.alinVis = JSON.stringify(alinVis);
    }

    const result = await calcularBatalla1(batalla);
    const resultadoBatalla = await setResultadoBatalla(
      batallaId,
      result,
      batalla.alinLoc,
      batalla.alinVis
    );

    if (batalla.tipo === "liga" && batalla.division) {
      await ordenarPosiciones(batalla.division);
    }

    res.send(resultadoBatalla);
  } catch (err) {
    await releaseBattleCalculationLock(batallaId);
    throw err;
  }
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
    BatallaModel.query({ eqLocId: usuarioId }).all().exec() as Promise<any[]>,
    BatallaModel.query({ eqVisId: usuarioId }).all().exec() as Promise<any[]>,
  ]);

  const byId = new Map<string, Batalla>();
  for (const item of [...(locales || []), ...(visitantes || [])]) {
    if (!item || !item.id || byId.has(item.id)) continue;
    if (query && query.tipo && item.tipo !== query.tipo) continue;
    byId.set(item.id, typeof item.toJSON === "function" ? item.toJSON() : item);
  }
  return Array.from(byId.values()).sort(
    (a, b) => Number(a.fecha || 0) - Number(b.fecha || 0)
  );
}