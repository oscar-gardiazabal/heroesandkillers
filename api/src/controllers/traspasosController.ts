import express from 'express';

import TraspasoModel from '@/models/traspaso';
import CriaturaModel from '@/models/criatura';
import UsuarioModel from '@/models/usuario';
import { ensureUsuarioId } from '@/services/usuario';
import { seedMazmorras, formatMazmorraItem } from '@/services/traspasos';

const router = express.Router();

router.get('/', async function (req, res) {
  let traspasos: any[] = await TraspasoModel.scan().exec() as any[];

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
  const oferta = Math.round(Number(req.body.oferta));

  if (!oferta || oferta <= 0) {
    return res.status(400).send("Oferta inválida");
  }

  const traspasoDoc = await TraspasoModel.get(traspasoId);
  if (!traspasoDoc) {
    return res.status(404).send("Subasta no encontrada");
  }
  const traspaso = traspasoDoc.toJSON() as any;

  if (traspaso.vendedor === usuarioId) {
    return res.status(400).send("No puedes pujar por tu propia criatura");
  }

  const basePrecio = Number(traspaso.pujaMax || traspaso.precio || 50);
  const pujaMinima = traspaso.pujaMax ? Math.ceil(basePrecio * 1.02) : basePrecio;
  if (oferta < pujaMinima) {
    return res.status(400).send("La puja mínima es " + pujaMinima);
  }

  const usuarioDoc = await UsuarioModel.get(usuarioId);
  const usuario = usuarioDoc && (usuarioDoc.toJSON() as any);
  if (!usuario || (usuario.oro || 0) < oferta) {
    return res.status(400).send("No tienes suficiente oro");
  }

  const pujas = (traspaso.pujas || "") + usuarioId + "," + oferta + ";";
  const updated = await TraspasoModel.update(
    { id: traspasoId },
    {
      comprador: usuarioId,
      pujaMax: oferta,
      precio: oferta,
      pujas
    }
  );

  res.send(updated ? updated.toJSON() : { id: traspasoId, comprador: usuarioId, pujaMax: oferta, precio: oferta, pujas });
});

export default router;
