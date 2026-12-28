import * as dynamoose from "dynamoose";
import UsuarioModel, { Usuario } from "@/models/usuario";
import UserModel, { User } from "@/models/user";
import TrofeoModel from "@/models/trofeo";
import MensajeUsuarioModel from "@/models/mensajeUsuario";
import TraspasoModel from "@/models/traspaso";
import { v4 } from "uuid";

import { createTiempo } from "@/services/tiempo";
import { crearCriatura, crearCriaturaAcademia, eliminarCriaturas } from "@/services/criaturas"
import { checkDivision } from "@/services/division";

import {
  posicion0Division,
  divisionAbsolutaByPosicion,
  subDivision,
  numUsuariosDivision,
  posicionAbsoluta
} from "@/services/division";
import BatallaModel from "@/models/batalla";

const leagueUsers = 10;

export async function getUsuario(userId: string): Promise<Usuario | undefined> {
  const userDoc = await UsuarioModel.get(userId);
  return userDoc && (userDoc.toJSON() as Usuario);
}

async function claimInactiveSlot(updateData: Record<string, any>): Promise<Usuario | undefined> {
  const candidates = ((await UsuarioModel
    .scan({ activo: 0 })
    .attributes(["id", "posicion"])
    .all()
    .exec()) || []) as any[];

  if (!candidates.length) {
    return undefined;
  }

  const sorted = [...candidates].sort(
    (a, b) => (Number(a.posicion) || 999999) - (Number(b.posicion) || 999999)
  );

  for (const candidate of sorted) {
    if (!candidate || !candidate.id) continue;
    try {
      const updatedDoc = await UsuarioModel.update(
        { id: candidate.id },
        updateData,
        { condition: new dynamoose.Condition().where("activo").eq(0), return: "document" }
      );
      if (updatedDoc) {
        return typeof (updatedDoc as any).toJSON === "function"
          ? ((updatedDoc as any).toJSON() as Usuario)
          : (updatedDoc as any);
      }
      const fetched = await UsuarioModel.get(candidate.id);
      if (fetched) return fetched.toJSON() as Usuario;
    } catch (_) {
      // Another concurrent signup claimed this slot first; try next candidate.
    }
  }

  return undefined;
}

export async function crearUsuario(username?: string): Promise<Usuario> {
  const activos = await usuariosActivos();
  const posicion = activos + 1;

  if (posicion === 1) {
    await createTiempo("entreno");
  }

  const division = divisionAbsolutaByPosicion(posicion);

  if (posicion === 1) {
    const usuarios = await UsuarioModel.scan({ posicion: { ge: posicion } }).count().exec();
    if (!usuarios.count) {
      await rellenarUsuarios(division);
    }
  }

  const updateData: Record<string, any> = {
    activo: 1,
    oro: 5000,
    cons: "",
    alin: "",
    alinAcad: "",
    entreno: "",
  };
  if (username) {
    updateData.username = username;
  }

  let usuario = await claimInactiveSlot(updateData);
  if (!usuario) {
    await rellenarUsuarios(division);
    usuario = await claimInactiveSlot(updateData);
  }
  if (!usuario) {
    await rellenarUsuarios(division + 1);
    usuario = await claimInactiveSlot(updateData);
  }
  if (!usuario) {
    throw new Error("No se pudo asignar un club libre");
  }

  const usuarioId = usuario.id;

  await eliminarCriaturas(usuarioId);
  const promises: Promise<any>[] = [];
  for (let i = 0; i < 10; i++) {
    promises.push(crearCriatura(usuarioId));
  }
  for (let i = 0; i < 10; i++) {
    promises.push(crearCriaturaAcademia(usuarioId));
  }
  await Promise.all(promises);

  return Object.assign({}, usuario, updateData);
}

const pendingUsuarioByUserId = new Map<string, Promise<string>>();
const usuarioIdCache = new Map<string, { value: string; expiresAt: number }>();
const USUARIO_CACHE_TTL_MS = 60 * 1000;

export async function ensureUsuarioId(user: User, username?: string): Promise<string> {
  if (!user || !user.id) {
    const err: any = new Error("Unauthorized");
    err.status = 401;
    throw err;
  }

  const cached = usuarioIdCache.get(user.id);
  if (cached && cached.expiresAt > Date.now()) {
    user.usuario_id = cached.value;
    return cached.value;
  }

  const pending = pendingUsuarioByUserId.get(user.id);
  if (pending) {
    const resolvedId = await pending;
    user.usuario_id = resolvedId;
    return resolvedId;
  }

  const task = (async () => {
    const userDoc = await UserModel.get(user.id);
    if (!userDoc) {
      usuarioIdCache.delete(user.id);
      const err: any = new Error("Unauthorized");
      err.status = 401;
      throw err;
    }

    const dbUser = userDoc.toJSON() as User;
    if (dbUser && dbUser.usuario_id) {
      const clubDoc = await UsuarioModel.get(dbUser.usuario_id);
      if (clubDoc) {
        usuarioIdCache.set(user.id, {
          value: dbUser.usuario_id,
          expiresAt: Date.now() + USUARIO_CACHE_TTL_MS,
        });
        user.usuario_id = dbUser.usuario_id;
        return dbUser.usuario_id;
      }
    }

    const usuario = await crearUsuario(username);
    await UserModel.update({ id: user.id }, { usuario_id: usuario.id });
    usuarioIdCache.set(user.id, {
      value: usuario.id,
      expiresAt: Date.now() + USUARIO_CACHE_TTL_MS,
    });
    user.usuario_id = usuario.id;
    return usuario.id;
  })();

  pendingUsuarioByUserId.set(user.id, task);
  try {
    return await task;
  } finally {
    pendingUsuarioByUserId.delete(user.id);
  }
}

export async function usuariosActivos(): Promise<number> {
  const response = await UsuarioModel.scan({ activo: 1 }).count().exec();
  return response.count;
}

export async function rellenarUsuarios(division: number, numero?: number) {
  numero = numero || numUsuariosDivision(division);
  const posicion0 = posicion0Division(division);
  const promises: Promise<any>[] = [];

  for (let i = 0; i < numero; i++) {
    const posicion = posicion0 + i;
    const response = await UsuarioModel.scan({ posicion }).count().exec();
    if (response.count) {
      continue;
    }

    const sub = await subDivision(division, i);
    const usuarioId = v4();
    await UsuarioModel.create({
      id: usuarioId,
      division: sub.division,
      div: sub.division,
      username: "bot_" + posicion,
      puntos: "0,0-0",
      posicion,
      activo: 0
    });

    for (let j = 0; j < 10; j++) {
      promises.push(crearCriatura(usuarioId));
    }
    for (let k = 0; k < 10; k++) {
      promises.push(crearCriaturaAcademia(usuarioId));
    }
  }

  await Promise.all(promises);
}

export async function getNewUsuario(): Promise<Usuario> {
  const usuarios = await UsuarioModel
    .scan({ activo: 0 })
    .attributes(["id", "posicion"])
    .all()
    .exec();

  if (!usuarios || !usuarios.length) {
    throw new Error("getNewUsuario !usuarios.length");
  }

  const usuario = getMinPosicion(usuarios);
  const usuarioDoc = await UsuarioModel.get(usuario.id);
  if (!usuarioDoc) {
    throw new Error("Usuario no encontrado");
  }
  return usuarioDoc.toJSON() as any;
}

function getMinPosicion(usuarios: any): Usuario {
  let minUsuario = usuarios[0];
  let min = usuarios[0].posicion;

  for (const usuario of usuarios) {
    if (usuario.posicion < min) {
      min = usuario.posicion;
      minUsuario = usuario;
    }
  }

  return minUsuario;
}

export async function loadUsuario(id: string) {
  const usuarioDoc = await UsuarioModel.get(id);
  return usuarioDoc ? usuarioDoc.toJSON() : undefined;
}

export async function getUsuariosActivos(): Promise<Usuario[]> {
  const usuarios = await UsuarioModel.scan({ activo: 1 }).all().exec();
  return (usuarios || []) as any[];
}

export function getName(usuario): string {
  return (usuario && usuario.username) || "bot_" + (usuario && usuario.id ? usuario.id : "");
}

export async function getUsuariosDivision(division: number): Promise<Usuario[]> {
  const usuarios: any[] = await UsuarioModel.scan({ division }).all().exec();
  return usuarios || [];
}

function parsePuntos(raw?: string): { puntos: number; bajas: number; muertes: number } {
  const [ptsPart = "0", ratioPart = "0-0"] = (raw || "0,0-0").split(",");
  const [bajasPart = "0", muertesPart = "0"] = ratioPart.split("-");
  return {
    puntos: Number(ptsPart) || 0,
    bajas: Number(bajasPart) || 0,
    muertes: Number(muertesPart) || 0,
  };
}

export async function ordenarPosiciones(division: number) {
  const usuarios: Usuario[] = ((await UsuarioModel.scan({ division }).all().exec()) || []) as any[];
  if (!usuarios.length) return;

  const ordenados = [...usuarios].sort((a, b) => {
    const sa = parsePuntos(a.puntos);
    const sb = parsePuntos(b.puntos);
    if (sb.puntos !== sa.puntos) return sb.puntos - sa.puntos;
    if (sb.bajas !== sa.bajas) return sb.bajas - sa.bajas;
    if (sa.muertes !== sb.muertes) return sa.muertes - sb.muertes;
    return (a.posicion || 0) - (b.posicion || 0);
  });

  const promises = ordenados.map((usuario, i) => {
    const posicion = posicionAbsoluta(division, i + 1);
    return UsuarioModel.update({ id: usuario.id }, { posicion });
  });

  await Promise.all(promises);
}

export async function loadUsuarioPosicion(posicion: number): Promise<Usuario | undefined> {
  const usuarios: any[] = await UsuarioModel.scan({ posicion }).all().exec();
  return usuarios && usuarios[0];
}

export async function copaLiga(division: number) {
  const dias = Date.now() / 86400000;
  const usuarios: any[] = ((await UsuarioModel.scan({ division }).all().exec()) || []) as any[];
  if (!usuarios.length) return undefined;

  const posiciones: number[] = usuarios
    .map((u) => Number(u.posicion))
    .filter((p) => Number.isFinite(p) && p > 0);
  if (!posiciones.length) return undefined;

  const min = Math.min(...posiciones);
  const usuario = usuarios.find((u) => Number(u.posicion) === min) || usuarios[0];
  if (!usuario || !usuario.id) return undefined;

  return await TrofeoModel.create({
    usuario: usuario.id,
    tipo: "liga",
    rango: division,
    fecha: dias
  });
}

export async function repararUsuarios(division: number): Promise<void> {
  const batallas = ((await BatallaModel.scan({ division }).attributes(["eqLocId", "eqVisId"]).all().exec()) || []) as any[];
  const ids = Array.from(
    new Set(
      batallas
        .reduce((acc: string[], b: any) => {
          if (b && b.eqLocId) acc.push(String(b.eqLocId));
          if (b && b.eqVisId) acc.push(String(b.eqVisId));
          return acc;
        }, [])
    )
  );

  let slot = 1;
  for (const id of ids) {
    const existing = await UsuarioModel.get(id);
    if (!existing) {
      const posicion = posicionAbsoluta(division, Math.min(10, slot));
      slot++;
      await UsuarioModel.create({
        id,
        division,
        div: division,
        posicion,
        username: "bot_" + posicion,
        puntos: "0,0-0",
        activo: 0,
      });
    }
  }
}

export async function getLiga(div: number): Promise<Usuario[]> {
  let mapa = await getUsuariosDivision(div);
  if (mapa.length !== leagueUsers) {
    await checkDivision(div, mapa.length);
    mapa = await getUsuariosDivision(div);
  }

  return mapa.map((raw: any) => {
    const usuario = typeof raw.toJSON === "function" ? raw.toJSON() : Object.assign({}, raw);
    usuario.alin = "";
    usuario.alinAcad = "";
    usuario.entreno = "";
    usuario.pujas = "";
    usuario.graficos = "";
    usuario.academia = "";
    usuario.oro = 0;
    return usuario;
  });
}

export async function eliminarCuentaUsuario(user: User): Promise<void> {
  if (!user || !user.id) return;

  let usuarioId = user.usuario_id;
  try {
    const docUser = await UserModel.get(user.id);
    const dbUser = docUser && (docUser.toJSON() as User);
    if (dbUser && dbUser.usuario_id) {
      usuarioId = dbUser.usuario_id;
    }
  } catch (_) {}

  if (usuarioId) {
    try {
      const actualDoc = await UsuarioModel.get(usuarioId);
      const actual = actualDoc && (actualDoc.toJSON() as Usuario);
      if (actual) {
        await UsuarioModel.update(
          { id: usuarioId },
          {
            activo: 0,
            username: "bot_" + (actual.posicion || "0"),
            cons: "",
            alin: "",
            alinAcad: "",
            entreno: "",
            oro: 0,
          }
        );
      }
    } catch (err) {
      console.warn("eliminarCuentaUsuario reset club err", err);
    }

    try {
      const sellerAuctions = ((await TraspasoModel.scan({ vendedor: usuarioId }).all().exec()) || []) as any[];
      await Promise.all(
        sellerAuctions
          .filter((t: any) => t && t.id)
          .map((t: any) => TraspasoModel.update({ id: t.id }, { vendedor: "mazmorras" }))
      );
    } catch (err) {
      console.warn("eliminarCuentaUsuario auctions err", err);
    }

    try {
      const [sentMsgs, receivedMsgs] = await Promise.all([
        MensajeUsuarioModel.scan({ emisor: usuarioId }).all().exec(),
        MensajeUsuarioModel.scan({ receptor: usuarioId }).all().exec(),
      ]);
      const msgIds = new Set<string>();
      for (const m of [...(sentMsgs || []), ...(receivedMsgs || [])] as any[]) {
        if (m && m.id) msgIds.add(String(m.id));
      }
      await Promise.all(Array.from(msgIds).map((id) => MensajeUsuarioModel.delete({ id })));
    } catch (err) {
      console.warn("eliminarCuentaUsuario messages err", err);
    }
  }

  usuarioIdCache.delete(user.id);
  try {
    await UserModel.delete({ id: user.id });
  } catch (err) {
    console.warn("eliminarCuentaUsuario user delete err", err);
  }
}