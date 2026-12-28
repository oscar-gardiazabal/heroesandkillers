import express from 'express';

import UsuarioModel from "@/models/usuario";
import MensajeUsuarioModel from "@/models/mensajeUsuario";
import MensajePrensaModel from "@/models/mensajePrensa";
import { ensureUsuarioId } from "@/services/usuario";

const router = express.Router();

router.get("/prensa/:division", async function (req, res) {
  const division = Number(req.params.division);
  if (!division) return res.status(400).end("!division");
  const raw = ((await MensajePrensaModel.query({ division }).all().exec()) || []) as any[];
  const prensa = raw
    .map((m) => (typeof m.toJSON === "function" ? m.toJSON() : m))
    .sort((a, b) => {
      const ta = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const tb = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return ta - tb;
    });
  res.send(prensa);
});

router.get("/usuario", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) return res.send([]);
  const usuario = usuarioDoc.toJSON();

  const [emisor, receptor] = await Promise.all([
    MensajeUsuarioModel.query({ emisor: usuario.id }).all().exec() as Promise<any[]>,
    MensajeUsuarioModel.query({ receptor: usuario.id }).all().exec() as Promise<any[]>,
  ]);

  const byId = new Map<string, any>();
  for (const item of [...(emisor || []), ...(receptor || [])]) {
    const m = typeof item.toJSON === "function" ? item.toJSON() : item;
    if (m && m.id && !byId.has(m.id)) {
      byId.set(m.id, m);
    }
  }

  const all = Array.from(byId.values()).sort((a, b) => {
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
});

router.post("/usuario", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const body = req.body || {};
  const mensaje = typeof body.mensaje === "string" ? body.mensaje.trim().slice(0, 2000) : "";
  const asunto = typeof body.asunto === "string" ? body.asunto.trim().slice(0, 160) : "";
  const receptor = typeof body.receptor === "string" ? body.receptor.trim() : "";

  if (!receptor || !asunto || !mensaje) {
    return res.status(400).send("Faltan datos del mensaje");
  }

  const mensajes = await MensajeUsuarioModel.create({
    mensaje,
    asunto,
    emisor: usuarioId,
    receptor,
    leido: 0,
  });

  res.send(mensajes);
});

router.post("/prensa", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) return res.status(404).end("!usuario");
  const usuario = usuarioDoc.toJSON();

  const body = req.body || {};
  const mensaje = typeof body.mensaje === "string" ? body.mensaje.trim().slice(0, 500) : "";
  if (!mensaje) {
    return res.status(400).send("Mensaje vacío");
  }

  const mensajes = await MensajePrensaModel.create({
    usuario: usuarioId,
    mensaje,
    division: usuario.division
  });

  res.send(mensajes);
});

export default router