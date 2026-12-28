import * as dynamoose from 'dynamoose';
import express from 'express';

import TraspasoModel from '@/models/traspaso';
import CriaturaModel from '@/models/criatura';
import UsuarioModel from '@/models/usuario';
import { ensureUsuarioId } from '@/services/usuario';
import {
  seedMazmorras,
  formatMazmorraItem,
  AUCTION_TTL_MS,
  resolveExpiredAuctionsAndRestock,
} from '@/services/traspasos';

const router = express.Router();

router.get('/', async function (req, res) {
  let traspasos: any[] = ((await TraspasoModel.scan().all().exec()) || []) as any[];

  const nowMs = Date.now();
  const hasExpired = traspasos.some((t: any) => {
    const ts = t && t.createdAt ? new Date(t.createdAt).getTime() : 0;
    return ts > 0 && nowMs - ts >= AUCTION_TTL_MS;
  });
  if (hasExpired) {
    await resolveExpiredAuctionsAndRestock();
    traspasos = ((await TraspasoModel.scan().all().exec()) || []) as any[];
  }

  if (!traspasos || !traspasos.length) {
    const seeded = await seedMazmorras(10);
    const items = seeded.map(({ traspaso, criatura }) => formatMazmorraItem(traspaso, criatura));
    if (req.query.misPujas === '1') {
      return res.send([]);
    }
    return res.send(items);
  }

  let usuarioId = "";
  if (req.query.misPujas === '1') {
    if (!req.user) return res.status(401).end("!user");
    usuarioId = await ensureUsuarioId(req.user);
    traspasos = traspasos.filter((t) => {
      const pujas = t.pujas || "";
      return t.comprador === usuarioId || pujas.includes(usuarioId + ",");
    });
  }

  const items = await Promise.all(
    traspasos.map(async (t) => {
      const raw = typeof t.toJSON === 'function' ? t.toJSON() : t;
      const criaturaDoc = await CriaturaModel.get(raw.criatura);
      if (!criaturaDoc) return null;
      return formatMazmorraItem(raw, criaturaDoc.toJSON());
    })
  );

  res.send(items.filter(Boolean));
});

router.post('/pujar/:traspasoId', async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const traspasoId = req.params.traspasoId;
  const body = req.body || {};
  const oferta = Math.round(Number(body.oferta));

  if (!Number.isFinite(oferta) || oferta <= 0) {
    return res.status(400).send("Oferta inválida");
  }

  const traspasoDoc = await TraspasoModel.get(traspasoId);
  if (!traspasoDoc) {
    return res.status(404).send("Subasta no encontrada");
  }
  const traspaso = traspasoDoc.toJSON() as any;

  const createdAtMs = traspaso.createdAt ? new Date(traspaso.createdAt).getTime() : 0;
  if (createdAtMs > 0 && Date.now() - createdAtMs >= AUCTION_TTL_MS) {
    return res.status(400).send("La subasta ha finalizado");
  }

  if (traspaso.vendedor === usuarioId) {
    return res.status(400).send("No puedes pujar por tu propia criatura");
  }

  const prevMax = Number(traspaso.pujaMax || 0);
  const prevBuyer = typeof traspaso.comprador === "string" ? traspaso.comprador : "";
  const prevEscrowed = Number(traspaso.escrowed || 0) === 1;

  const basePrecio = Number(prevMax || traspaso.precio || 50);
  const pujaMinima = prevMax > 0 ? Math.ceil(basePrecio * 1.02) : basePrecio;
  if (oferta < pujaMinima) {
    return res.status(400).send("La puja mínima es " + pujaMinima);
  }

  const costToBidder = prevBuyer === usuarioId && prevEscrowed ? oferta - prevMax : oferta;

  const usuarioDoc = await UsuarioModel.get(usuarioId);
  const usuario = usuarioDoc && (usuarioDoc.toJSON() as any);
  const currentOro = Number((usuario && usuario.oro) || 0);
  if (!usuario || currentOro < costToBidder) {
    return res.status(400).send("No tienes suficiente oro");
  }

  const nuevoOro = currentOro - costToBidder;
  try {
    await UsuarioModel.update(
      { id: usuarioId },
      { oro: nuevoOro },
      { condition: new dynamoose.Condition().where("oro").ge(costToBidder) } as any
    );
  } catch (_) {
    return res.status(400).send("No tienes suficiente oro");
  }

  const pujas = (traspaso.pujas || "") + usuarioId + "," + oferta + ";";
  let updated;
  try {
    updated = await TraspasoModel.update(
      { id: traspasoId },
      {
        comprador: usuarioId,
        pujaMax: oferta,
        precio: oferta,
        pujas,
        escrowed: 1,
      },
      { condition: new dynamoose.Condition().where("pujaMax").eq(prevMax) } as any
    );
  } catch (_) {
    // Lost concurrent bid race: refund escrowed delta immediately.
    const latestBidderDoc = await UsuarioModel.get(usuarioId);
    const latestBidder = latestBidderDoc && (latestBidderDoc.toJSON() as any);
    if (latestBidder) {
      await UsuarioModel.update(
        { id: usuarioId },
        { oro: (Number(latestBidder.oro) || 0) + costToBidder }
      );
    }
    return res.status(409).send("Otro jugador acaba de superar esa puja");
  }

  if (prevBuyer && prevBuyer !== usuarioId && prevMax > 0 && prevEscrowed) {
    try {
      const prevBuyerDoc = await UsuarioModel.get(prevBuyer);
      const prevBuyerData = prevBuyerDoc && (prevBuyerDoc.toJSON() as any);
      if (prevBuyerData) {
        await UsuarioModel.update(
          { id: prevBuyer },
          { oro: (Number(prevBuyerData.oro) || 0) + prevMax }
        );
      }
    } catch (refundErr) {
      console.error("Error refunding outbid user", prevBuyer, refundErr);
    }
  }

  const payload = updated
    ? updated.toJSON()
    : { id: traspasoId, comprador: usuarioId, pujaMax: oferta, precio: oferta, pujas, escrowed: 1 };
  res.send(Object.assign({}, payload, { oroRestante: nuevoOro }));
});

export default router;
