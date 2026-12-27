import express from 'express';

import UsuarioModel from "@/models/usuario";

import { ensureUsuarioId, eliminarCuentaUsuario, getLiga, getUsuariosDivision } from "@/services/usuario";
import { guardarEquipo } from "@/services/criaturas";

const router = express.Router();
const ALLOWED_SELF_FIELDS = ["alin", "alinAcad", "entreno", "graficos", "username"] as const;

router.get("/", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  console.log("usuarioId", usuarioId)
  const usuario = await UsuarioModel.get(usuarioId);

  res.send(usuario);
});

router.get("/ranking", async function (_req, res) {
  const raw = ((await UsuarioModel.scan().exec()) || []) as any[];
  const list = raw
    .map((u) => (typeof u.toJSON === "function" ? u.toJSON() : u))
    .filter((u) => u && u.id)
    .sort((a, b) => {
      const divDiff = Number(a.division || 99) - Number(b.division || 99);
      if (divDiff !== 0) return divDiff;
      return Number(a.posicion || 999) - Number(b.posicion || 999);
    });
  res.send(list.slice(0, 50));
});

router.get("/:usuarioId", async function (req, res) {
  const usuarioId = req.params.usuarioId;
  const usuario = await UsuarioModel.get(usuarioId);
  res.send(usuario);
});

router.get("/alin/:usuarioId", async function (req, res) {
  const usuarioId = req.params.usuarioId;
  const alin = await guardarEquipo(usuarioId);
  res.send(alin);
});

router.get("/liga/:division", async function (req, res) {
  const division = Number(req.params.division);
  if (!division) return res.status(400).end("!division");
  const alin = await getLiga(division);
  res.send(alin);
});

router.post("/me", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const body = req.body || {};
  const updateData: Record<string, any> = {};

  for (const field of ALLOWED_SELF_FIELDS) {
    if (field in body) {
      updateData[field] = body[field];
    }
  }

  if ("username" in updateData) {
    const cleanName = typeof updateData.username === "string"
      ? updateData.username.trim().replace(/\s+/g, " ")
      : "";
    if (cleanName.length < 2 || cleanName.length > 24) {
      return res.status(400).end("El nombre debe tener entre 2 y 24 caracteres");
    }
    if (/^bot_/i.test(cleanName)) {
      return res.status(400).end("El nombre no puede empezar por bot_");
    }
    const actualDoc = await UsuarioModel.get(usuarioId);
    const actual = actualDoc && (actualDoc.toJSON() as any);
    if (actual && actual.division) {
      const rivales = await getUsuariosDivision(actual.division);
      const duplicate = rivales.some(
        (u) => u.id !== usuarioId && (u.username || "").trim().toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return res.status(409).end("Ese nombre ya está en uso en tu división");
      }
    }
    updateData.username = cleanName;
  }

  if (!Object.keys(updateData).length) {
    return res.status(400).end("Sin campos válidos para actualizar");
  }

  const response = await UsuarioModel.update({ id: usuarioId }, updateData);
  res.send(response);
});

router.delete("/me", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  await eliminarCuentaUsuario(user);
  res.json({ ok: true });
});

export default router