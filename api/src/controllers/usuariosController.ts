import express from 'express';

import UsuarioModel from "@/models/usuario";

import { ensureUsuarioId, eliminarCuentaUsuario, getLiga, getUsuariosDivision } from "@/services/usuario";
import {
  guardarEquipo,
  ENTRENO_KEYS,
  VALID_CLASES,
  VALID_ACTITUDES,
} from "@/services/criaturas";

const router = express.Router();
const ALLOWED_SELF_FIELDS = ["alin", "alinAcad", "entreno", "graficos", "username"] as const;

function redactPublicUsuario(raw: any) {
  const u = typeof raw.toJSON === "function" ? raw.toJSON() : Object.assign({}, raw);
  u.alin = "";
  u.alinAcad = "";
  u.entreno = "";
  u.pujas = "";
  u.graficos = "";
  u.academia = "";
  u.oro = 0;
  return u;
}

function validateEntrenoPayload(raw: any): string | null {
  let obj: any = raw;
  if (typeof raw === "string") {
    try {
      obj = JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    return null;
  }
  const clean: Record<string, number> = {};
  let sum = 0;
  for (const k of ENTRENO_KEYS) {
    const val = Number(obj[k] !== undefined ? obj[k] : 0);
    if (!Number.isFinite(val) || val < 0 || val > 4 || Math.round(val) !== val) {
      return null;
    }
    clean[k] = val;
    sum += val;
  }
  if (sum > 13) {
    return null;
  }
  return JSON.stringify(clean);
}

function validateAlinPayload(raw: any): string | null {
  let parsed: any = raw;
  if (typeof raw === "string") {
    if (raw.trim() === "") return "";
    try {
      parsed = JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }
  if (!parsed || typeof parsed !== "object") {
    return null;
  }

  if (Array.isArray(parsed)) {
    if (parsed.length > 5) return null;
    const seen = new Set<string>();
    const cleanArr: any[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id) {
        return null;
      }
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      const pos = Math.floor(Number(item.posicion));
      if (!Number.isFinite(pos) || pos < 0 || pos > 14) return null;
      const clase = VALID_CLASES.indexOf(item.clase) !== -1 ? item.clase : "barbaro";
      const actitud = VALID_ACTITUDES.indexOf(item.actitud) !== -1 ? item.actitud : "moderado";
      cleanArr.push({ id: item.id, posicion: pos, clase, actitud });
    }
    return JSON.stringify(cleanArr);
  }

  const keys = Object.keys(parsed);
  if (keys.length > 5) return null;
  const cleanMap: Record<string, any> = {};
  for (const cid of keys) {
    const cfg = parsed[cid];
    if (!cid || !cfg || typeof cfg !== "object") return null;
    const x = Math.floor(Number(cfg.x));
    const y = Math.floor(Number(cfg.y));
    if (!Number.isFinite(x) || x < 0 || x > 2) return null;
    if (!Number.isFinite(y) || y < 0 || y > 4) return null;
    const clase = VALID_CLASES.indexOf(cfg.clase) !== -1 ? cfg.clase : "barbaro";
    const actitud = VALID_ACTITUDES.indexOf(cfg.actitud) !== -1 ? cfg.actitud : "moderado";
    cleanMap[cid] = { x, y, clase, actitud };
  }
  return JSON.stringify(cleanMap);
}

router.get("/", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const usuario = await UsuarioModel.get(usuarioId);
  res.send(usuario);
});

router.get("/ranking", async function (_req, res) {
  const raw = ((await UsuarioModel.scan().all().exec()) || []) as any[];
  const list = raw
    .map((u) => redactPublicUsuario(u))
    .filter((u) => u && u.id)
    .sort((a, b) => {
      const divDiff = Number(a.division || 99) - Number(b.division || 99);
      if (divDiff !== 0) return divDiff;
      return Number(a.posicion || 999) - Number(b.posicion || 999);
    });
  res.send(list.slice(0, 50));
});

router.get("/alin/:usuarioId", async function (req, res) {
  const usuarioId = req.params.usuarioId;
  let requesterUsuarioId = "";
  if (req.user && req.user.id) {
    try {
      requesterUsuarioId = await ensureUsuarioId(req.user);
    } catch (_) {}
  }

  const alin = await guardarEquipo(usuarioId, undefined, false);
  if (requesterUsuarioId === usuarioId) {
    return res.send(alin);
  }

  const redacted = alin.map((raw: any) => {
    const c = Object.assign({}, raw);
    delete c.usuario;
    delete c.fuerza;
    delete c.magia;
    delete c.agilidad;
    delete c.reflejos;
    delete c.constitucion;
    delete c.defensa;
    delete c.reaccion;
    return c;
  });
  res.send(redacted);
});

router.get("/liga/:division", async function (req, res) {
  const division = Number(req.params.division);
  if (!division) return res.status(400).end("!division");
  const alin = await getLiga(division);
  res.send(alin);
});

router.get("/:usuarioId", async function (req, res) {
  const usuarioId = req.params.usuarioId;
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) return res.status(404).end("!usuario");

  let requesterUsuarioId = "";
  if (req.user && req.user.id) {
    try {
      requesterUsuarioId = await ensureUsuarioId(req.user);
    } catch (_) {}
  }

  if (requesterUsuarioId === usuarioId) {
    return res.send(usuarioDoc);
  }
  res.send(redactPublicUsuario(usuarioDoc));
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

  if ("entreno" in updateData) {
    const validEntreno = validateEntrenoPayload(updateData.entreno);
    if (validEntreno === null) {
      return res.status(400).end("Configuración de entrenamiento inválida");
    }
    updateData.entreno = validEntreno;
  }

  if ("alin" in updateData) {
    const validAlin = validateAlinPayload(updateData.alin);
    if (validAlin === null) {
      return res.status(400).end("Alineación inválida");
    }
    updateData.alin = validAlin;
  }

  if ("alinAcad" in updateData) {
    const validAlinAcad = validateAlinPayload(updateData.alinAcad);
    if (validAlinAcad === null) {
      return res.status(400).end("Alineación de academia inválida");
    }
    updateData.alinAcad = validAlinAcad;
  }

  if ("graficos" in updateData) {
    if (typeof updateData.graficos !== "string" || updateData.graficos.length > 64) {
      return res.status(400).end("Configuración gráfica inválida");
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