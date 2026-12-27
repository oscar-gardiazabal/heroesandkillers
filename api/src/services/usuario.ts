import UsuarioModel, { Usuario } from "@/models/usuario";
import UserModel, { User } from "@/models/user";
import TrofeoModel from "@/models/trofeo";
import MensajeUsuarioModel from "@/models/mensajeUsuario";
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
  return userDoc && userDoc.toJSON() as Usuario;
}

export async function crearUsuario(username?: string): Promise<Usuario> {

  console.log("usuariosActivos()")
  const activos = await usuariosActivos();
  console.log("usuariosActivos()", activos)
  const posicion = activos + 1;
  console.log("posicion", posicion);

  if (1 == posicion) {
    console.log("createTiempo()")
    await createTiempo("entreno");
  }

  const division = divisionAbsolutaByPosicion(posicion);
  console.log("division", division);

  //TODO:
  // const posRelativa = 
  const posRelativa = posicion;

  if (1 == posRelativa) {
    console.log("1 == posRelativa")
    const usuarios = await UsuarioModel.scan({ posicion: { ge: posicion } }).exec()

    if (!usuarios.length) {
      console.log("rellenarUsuarios", division)
      await rellenarUsuarios(division);
    }
  }

  console.log("getNewUsuario")
  let usuario: Usuario;
  try {
    usuario = await getNewUsuario();
  } catch (e) {
    await rellenarUsuarios(division);
    usuario = await getNewUsuario();
  }

  const updateData: any = {
    activo: 1,
    oro: 5000,
    cons: ""
  };
  if (username) {
    updateData.username = username;
  }

  const usuarioId = usuario.id;

  const promises: any[] = [];

  console.log("UserModel.update")
  const userUpdatePromise = UsuarioModel.update({ id: usuarioId }, updateData);
  promises.push(userUpdatePromise);

  console.log("eliminarCriaturas", usuarioId)
  await eliminarCriaturas(usuarioId);
  for (let i = 0; i < 10; i++) {
    promises.push(crearCriatura(usuarioId));
  }
  for (let i = 0; i < 10; i++) {
    promises.push(crearCriaturaAcademia(usuarioId));
  }

  console.log("crearCriaturas");
  await Promise.all(promises);

  console.log("return usuario", usuario.id);
  return Object.assign({}, usuario, updateData);
}

const pendingUsuarioByUserId = new Map<string, Promise<string>>();
const usuarioIdCache = new Map<string, { value: string; expiresAt: number }>();
const USUARIO_CACHE_TTL_MS = 5 * 60 * 1000;

export async function ensureUsuarioId(user: User, username?: string): Promise<string> {
  if (user.usuario_id) {
    return user.usuario_id;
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
    const dbUser = userDoc && (userDoc.toJSON() as User);
    if (dbUser && dbUser.usuario_id) {
      usuarioIdCache.set(user.id, {
        value: dbUser.usuario_id,
        expiresAt: Date.now() + USUARIO_CACHE_TTL_MS,
      });
      user.usuario_id = dbUser.usuario_id;
      return dbUser.usuario_id;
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
  console.log("usuario rellenarUsuarios");

  numero = numero || numUsuariosDivision(division);

  let posicion0 = posicion0Division(division);

  const promises: any[] = [];

  for (let i = 0; i < numero; i++) {
    const posicion = posicion0 + i;

    //CHECK POSITION USER NOT EXISTS YET
    const response = await UsuarioModel.scan({ posicion }).count().exec();
    const userCount = response.count;

    if (userCount) {
      console.log("user already exists", userCount, posicion);
      continue;
    };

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

  console.log("crearCriaturas");
  await Promise.all(promises);
}

export async function getNewUsuario(): Promise<Usuario> {
  const usuarios = await UsuarioModel
    .scan({ activo: 0 })
    .attributes(["id", "posicion"])
    .exec();

  if (!usuarios || !usuarios.length) {
    throw "getNewUsuario !usuarios.length";
  }

  const usuario = getMinPosicion(usuarios);

  console.log("UsuarioModel.get", usuario.id);
  const usuarioDoc = await UsuarioModel.get(usuario.id);
  return usuarioDoc.toJSON() as any;
}

// https://codeburst.io/javascript-finding-minimum-and-maximum-values-in-an-array-of-objects-329c5c7e22a2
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
  return usuarioDoc.toJSON();
}

export async function getUsuariosActivos(): Promise<Usuario[]> {
  const usuarios = await UsuarioModel.scan({ activo: 1 }).exec();
  return usuarios as any[];
}

export function getName(usuario): string {
  return usuario.username || "bot_" + usuario.id;
}

export async function getUsuariosDivision(division: number): Promise<Usuario[]> {
  console.log("usuario getUsuariosDivision");
  const usuarios: any[] = await UsuarioModel.scan({ division }).exec();
  return usuarios;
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
  console.log("ordenarPosiciones");

  const usuarios: Usuario[] = (await UsuarioModel.scan({ division }).exec()) as any[];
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
  const usuarios: any[] = await UsuarioModel.scan({ posicion }).exec();
  return usuarios[0];
}

export async function copaLiga(division: number) {
  const date = new Date();
  const dias = (date.getTime() / 86400000);

  const usuarios: any[] = await UsuarioModel.scan({ division }).exec();
  const posiciones: number[] = usuarios.map(u => u.posicion);
  const min = Math.min(...posiciones);
  const usuario = usuarios.find(u => u.posicion == min);

  return await TrofeoModel.create({
    usuario: usuario.id,
    tipo: "liga",
    rango: division,
    fecha: dias
  })
}

//if missing
export async function repararUsuarios(division: number): Promise<void> {
  console.log("usuario repararUsuarios", division);

  const batallas = await BatallaModel.scan({ division }).attributes(["eqLocId"]).exec();
  const ids = batallas.map(b => b.eqLocId);

  for (const id of ids) {
    const response = await UsuarioModel.scan({ id }).count().exec();
    const count = response.count;

    if (!count) {
      await UsuarioModel.create({ id });
    }
  }
}

export async function getLiga(div: number): Promise<Usuario[]> {

  const mapa = await getUsuariosDivision(div);
  if (mapa.length != leagueUsers) {
    await checkDivision(div, mapa.length);
  }

  for (const usuario of mapa) {
    // usuario.username = getName(usuario);
    usuario.alin = "";
    usuario.alinAcad = "";
    usuario.entreno = "";
    usuario.pujas = "";
    usuario.graficos = "";
    usuario.academia = "";
    usuario.oro = 0;
  }

  return mapa;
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
          }
        );
      }
    } catch (err) {
      console.warn("eliminarCuentaUsuario reset club err", err);
    }

    try {
      const [sentMsgs, receivedMsgs] = await Promise.all([
        MensajeUsuarioModel.scan({ emisor: usuarioId }).exec(),
        MensajeUsuarioModel.scan({ receptor: usuarioId }).exec(),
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