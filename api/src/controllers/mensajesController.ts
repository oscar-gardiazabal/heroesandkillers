import express from 'express';

import UsuarioModel from "@/models/usuario";
import MensajeUsuarioModel from "@/models/mensajeUsuario";
import MensajePrensaModel from "@/models/mensajePrensa";
import { ensureUsuarioId } from "@/services/usuario";

const router = express.Router();

router.get("/prensa/:division", async function (req, res) {
  const division = Number(req.params.division);
  if (!division) return res.status(400).end("!division");
  const prensa = await MensajePrensaModel.scan({ division }).exec();
  res.send(prensa);
});

router.get("/usuario", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) return res.send([]);
  const usuario = usuarioDoc.toJSON();

  const emisor = ((await MensajeUsuarioModel.scan({ emisor: usuario.id }).exec()) || []) as any[];
  const receptor = ((await MensajeUsuarioModel.scan({ receptor: usuario.id }).exec()) || []) as any[];

  const all = [...emisor, ...receptor]
    .map((m) => (typeof m.toJSON === "function" ? m.toJSON() : m))
    .sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });

  res.send(all);
});

router.post("/leido/:mensajeId", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const mensajeId = req.params.mensajeId;
  const doc = await MensajeUsuarioModel.get(mensajeId);
  if (!doc) return res.status(404).end("!mensaje");
  const msg = doc.toJSON() as any;
  if (msg.receptor !== usuarioId) return res.status(403).end("!receptor");

  await MensajeUsuarioModel.update({ id: mensajeId }, { leido: 1 });
  res.send({ id: mensajeId, leido: 1 });
});

router.get("/nuevos", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) return res.json(0);
  const usuario = usuarioDoc.toJSON();

  const nuevos = await MensajeUsuarioModel.scan({ receptor: usuario.id, leido: 0 }).count().exec();
  res.json(nuevos.count);
})

router.post("/usuario", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);

  const mensaje = req.body.mensaje;
  const asunto = req.body.asunto;
  const receptor = req.body.receptor;

  const mensajes = await MensajeUsuarioModel.create({
    mensaje,
    asunto,
    emisor: usuarioId,
    receptor
  })

  res.send(mensajes);
});

router.post("/prensa", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) return res.status(404).end("!usuario");
  const usuario = usuarioDoc.toJSON();

  const mensaje = req.body.mensaje;

  const mensajes = await MensajePrensaModel.create({
    usuario: usuarioId,
    mensaje,
    division: usuario.division
  });

  res.send(mensajes);
});

export default router