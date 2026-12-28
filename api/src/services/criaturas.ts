import UsuarioModel, { Usuario } from "@/models/usuario";
import CriaturaModel, { Criatura } from "@/models/criatura";
import TiempoModel from "@/models/tiempo";
import { batchDeleteChunked } from "@/models/types";
import { v4 } from "uuid";

import { getUsuariosActivos } from "@/services/usuario";
import { loadTiempo } from "@/services/tiempo";

const raza = ["humano", "goblin", "muerto"];
const mutacion = ["alas", "puas", "ojos", "cuernos", "escamas", "marca"];
const elemento = ["fuego", "rayo", "hielo", "veneno", "piedra", "naturaleza"];

export const VALID_CLASES = ["barbaro", "arquero", "mago", "shinobi", "healer", "paladin"];
export const VALID_ACTITUDES = ["agresivo", "moderado", "cauto"];
export const ENTRENO_KEYS = [
  "fuerza",
  "magia",
  "agilidad",
  "reflejos",
  "constitucion",
  "defensa",
  "reaccion",
] as const;
export const DEFAULT_ENTRENO: Record<string, number> = {
  fuerza: 2,
  magia: 2,
  agilidad: 2,
  reflejos: 2,
  constitucion: 2,
  defensa: 2,
  reaccion: 1,
};

export function sanitizeEntrenoObject(input: any): Record<string, number> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return Object.assign({}, DEFAULT_ENTRENO);
  }
  const out: Record<string, number> = {};
  let sum = 0;
  for (const k of ENTRENO_KEYS) {
    const raw = Number(input[k]);
    const val = Number.isFinite(raw) ? Math.max(0, Math.min(4, Math.round(raw))) : 0;
    out[k] = val;
    sum += val;
  }
  if (sum > 13) {
    for (let idx = ENTRENO_KEYS.length - 1; idx >= 0 && sum > 13; idx--) {
      const k = ENTRENO_KEYS[idx];
      const reduce = Math.min(out[k], sum - 13);
      out[k] -= reduce;
      sum -= reduce;
    }
  }
  return out;
}

export async function getEquipo(usuarioId: string) {
  comprobarEntreno(String(usuarioId)).catch((err) =>
    console.error("comprobarEntreno error", err)
  );
  const equipo = (await getCriaturasUsuario(usuarioId)) as any[];

  return equipo.map((raw) => {
    const criatura = Object.assign({}, raw);
    delete criatura.usuario;
    delete criatura.fuerza;
    delete criatura.magia;
    delete criatura.agilidad;
    delete criatura.reflejos;
    delete criatura.constitucion;
    delete criatura.defensa;
    delete criatura.reaccion;
    delete criatura.xp;
    return criatura;
  });
}

export async function getCriaturasUsuario(usuarioId: string): Promise<Criatura[]> {
  const docs = ((await CriaturaModel.query({ usuario: usuarioId }).all().exec()) || []) as any[];
  return docs
    .map((c) => (typeof c.toJSON === "function" ? c.toJSON() : c))
    .filter((c) => c && Number(c.esAcademia || 0) !== 1);
}

export async function comprobarEntreno(editorId: string) {
  const dias = Date.now() / 86400000;
  const tiempo = await loadTiempo("entreno");
  const fechaEntreno = Number(tiempo.dia) || 0;

  if (fechaEntreno < dias - 7 && tiempo.estado !== "reservado") {
    const editor = String(editorId || "system");
    await TiempoModel.update(
      { nombreId: "entreno" },
      { estado: "reservado", editorId: editor }
    );

    try {
      await entrenar(editor);
      const hoy = Date.now() / 86400000;
      const dia = hoy + 2;
      await TiempoModel.update({ nombreId: "entreno" }, { estado: "", dia });
    } catch (err) {
      await TiempoModel.update({ nombreId: "entreno" }, { estado: "" });
      throw err;
    }
  }
}

export async function entrenar(editorId: string) {
  const tiempo = await loadTiempo("entreno");
  if (String(tiempo.editorId) === String(editorId)) {
    await entreno();
  }
}

export async function getEquipoAcademia(usuarioId: string) {
  const equipoAcademia = (await getAcademiaUsuario(usuarioId)) as any[];

  return equipoAcademia.map((raw) => {
    const criatura = Object.assign({}, raw);
    delete criatura.usuario;
    delete criatura.media;
    delete criatura.fuerza;
    delete criatura.magia;
    delete criatura.agilidad;
    delete criatura.reflejos;
    delete criatura.constitucion;
    delete criatura.defensa;
    delete criatura.reaccion;
    delete criatura.elemento;
    delete criatura.mutacion;
    delete criatura.evolucion;
    return criatura;
  });
}

export async function getAcademiaUsuario(usuarioId: string): Promise<Criatura[]> {
  const docs = ((await CriaturaModel.query({ usuario: usuarioId }).all().exec()) || []) as any[];
  const lista = docs
    .map((c) => (typeof c.toJSON === "function" ? c.toJSON() : c))
    .filter((c) => c && Number(c.esAcademia || 0) === 1);

  if (lista.length < 10) {
    const promises: Promise<Criatura>[] = [];
    for (let i = 0; i < 10 - lista.length; i++) {
      promises.push(crearCriaturaAcademia(usuarioId));
    }
    const creadas = await Promise.all(promises);
    return [...lista, ...creadas] as any[];
  }

  return lista as any[];
}

export async function guardarEquipo(usuarioId: string, tipo?: string, persistStats = true) {
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) return [];
  const usuario: Usuario = usuarioDoc.toJSON() as any;

  const isAcademia = tipo === "academia";
  let equipo = isAcademia
    ? await getAcademiaUsuario(usuarioId)
    : await getCriaturasUsuario(usuarioId);

  if (!equipo || !equipo.length) {
    const createPromises: Promise<Criatura>[] = [];
    for (let j = 0; j < 10; j++) {
      createPromises.push(
        isAcademia ? crearCriaturaAcademia(usuarioId) : crearCriatura(usuarioId)
      );
    }
    equipo = await Promise.all(createPromises);
  }

  const rawAlin = isAcademia ? usuario.alinAcad : usuario.alin;
  let alineacion: any[] = [];

  if (rawAlin && typeof rawAlin === "string") {
    try {
      const parsed = JSON.parse(rawAlin);
      if (Array.isArray(parsed)) {
        alineacion = parsed;
      } else if (parsed && typeof parsed === "object") {
        alineacion = Object.entries(parsed).map(([cid, cfg]: [string, any]) => {
          const x = Math.max(0, Math.min(2, Math.floor(Number((cfg && cfg.x) || 0))));
          const y = Math.max(0, Math.min(4, Math.floor(Number((cfg && cfg.y) || 0))));
          return {
            id: cid,
            posicion: x * 5 + y,
            clase: (cfg && cfg.clase) || "barbaro",
            actitud: (cfg && cfg.actitud) || "moderado",
          };
        });
      }
    } catch (_) {}
  }

  const ids: string[] = [];
  const posiciones: number[] = [];
  const promises: Promise<any>[] = [];

  for (let i = 0; i < alineacion.length && promises.length < 5; i++) {
    const entry = alineacion[i];
    if (!entry || typeof entry !== "object") continue;
    const id = typeof entry.id === "string" ? entry.id : "";
    if (!id || ids.indexOf(id) !== -1 || !equipo.some((c) => c.id === id)) continue;

    let rawPos = Math.floor(Number(entry.posicion));
    if (!Number.isFinite(rawPos) || rawPos < 0 || rawPos > 14) {
      rawPos = 0;
    }
    if (posiciones.indexOf(rawPos) !== -1) {
      for (let candidatePos = 0; candidatePos < 15; candidatePos++) {
        if (posiciones.indexOf(candidatePos) === -1) {
          rawPos = candidatePos;
          break;
        }
      }
    }

    const clase =
      typeof entry.clase === "string" && VALID_CLASES.indexOf(entry.clase) !== -1
        ? entry.clase
        : "barbaro";
    const actitud =
      typeof entry.actitud === "string" && VALID_ACTITUDES.indexOf(entry.actitud) !== -1
        ? entry.actitud
        : "moderado";

    ids.push(id);
    posiciones.push(rawPos);
    promises.push(criaturasBatalla(tipo, id, rawPos, actitud, clase, persistStats));
  }

  const criaturas = await Promise.all(promises);

  const idList: string[] = [...ids];
  const posicionList: number[] = [...posiciones];

  while (criaturas.length < 5) {
    let posicion = 0;
    for (let j = 0; j < 15; j++) {
      if (posicionList.indexOf(j) === -1) {
        posicion = j;
        break;
      }
    }

    let chosenItem: Criatura | undefined;
    for (let idx = 0; idx < equipo.length; idx++) {
      if (idList.indexOf(equipo[idx].id) === -1) {
        chosenItem = equipo[idx];
        break;
      }
    }

    if (chosenItem) {
      posicionList.push(posicion);
      idList.push(chosenItem.id);
      let claseFuerte = "barbaro";
      try {
        const candidateClase =
          chosenItem.clases && chosenItem.clases.split(";")[0].split(":")[0];
        if (candidateClase && VALID_CLASES.indexOf(candidateClase) !== -1) {
          claseFuerte = candidateClase;
        }
      } catch (_) {}

      const criatura = await criaturasBatalla(
        tipo,
        chosenItem.id,
        posicion,
        "moderado",
        claseFuerte,
        persistStats
      );
      if (criatura) {
        criaturas.push(criatura);
      }
    } else {
      break;
    }
  }

  return criaturas;
}

export async function criaturasBatalla(
  _tipo: any,
  id: string,
  posicion: number,
  actitud: string,
  clase: string,
  persistStats = true
) {
  const criaturaDoc: any = await CriaturaModel.get(id);
  if (!criaturaDoc) return null;
  const criatura: any =
    typeof criaturaDoc.toJSON === "function" ? criaturaDoc.toJSON() : Object.assign({}, criaturaDoc);

  if (persistStats) {
    criatura.clases = xpClases(criatura.clases || "", clase);
    criatura.xp = (Number(criatura.xp) || 0) + 0.3;
    const baseFrescura =
      typeof criatura.frescura === "number" && Number.isFinite(criatura.frescura)
        ? criatura.frescura
        : 100;
    criatura.frescura = Math.max(0, baseFrescura - 5);
    criatura.batallas = (Number(criatura.batallas) || 0) + 1;
    try {
      await CriaturaModel.update(
        { id: criatura.id },
        {
          clases: criatura.clases,
          xp: criatura.xp,
          frescura: criatura.frescura,
          batallas: criatura.batallas,
        }
      );
    } catch (err) {
      console.warn("criaturasBatalla persist err", id, err);
    }
  }

  return convertir(criatura, posicion, actitud, clase);
}

export async function convertir(criatura, posicion: number, actitud: string, clase: string) {

  const x = Math.floor(posicion / 5);
  const y = posicion - (x * 5);

  criatura.fuerza = Math.round(criatura.fuerza);
  criatura.magia = Math.round(criatura.magia);
  criatura.agilidad = Math.round(criatura.agilidad);
  criatura.reflejos = Math.round(criatura.reflejos);
  criatura.constitucion = Math.round(criatura.constitucion);
  criatura.defensa = Math.round(criatura.defensa);
  criatura.reaccion = Math.round(criatura.reaccion);
  criatura.xp = Math.round(criatura.xp);
  delete criatura.evolucion;
  delete criatura.precio;

  criatura.actitud = actitud;
  criatura.clase = clase;
  criatura.x = x + "";
  criatura.y = y + "";

  return criatura;
}

export function randomCriatura(criatura, num: number, edadInicial: number, max: number): Criatura {

  // calendar.add(Calendar.MONTH, -edadInicial);
  // calendar.add(Calendar.DAY_OF_WEEK, -(Math.random() * max * 30));
  const now = (new Date()).getTime();
  const time = edadInicial * 30 * 24 * 60 * 60 * 1000;

  criatura.aspecto = Math.floor(Math.random() * 3) + ";" + Math.floor(Math.random() * 3) + ";" + Math.floor(Math.random() * 3) + ";" + Math.floor(Math.random() * 3) + ";" + Math.floor(Math.random() * 3) + ";" + Math.floor(Math.random() * 3) + ";" + Math.floor(Math.random() * 3);

  criatura.sexo = 1;

  const razaInt = Math.floor((Math.random() * raza.length));
  criatura.raza = raza[razaInt];
  criatura.nombre = nombre(razaInt);

  criatura.mutacion = mutacion[Math.floor(Math.random() * mutacion.length)];
  criatura.elemento = elemento[Math.floor(Math.random() * elemento.length)];

  criatura.fuerza = (num - Math.sqrt(Math.random() * Math.pow(num, 2))) + 1.9999;
  criatura.magia = (num - Math.sqrt(Math.random() * Math.pow(num, 2))) + 1.9999;
  criatura.agilidad = (num - Math.sqrt(Math.random() * Math.pow(num, 2))) + 1.9999;
  criatura.reflejos = (num - Math.sqrt(Math.random() * Math.pow(num, 2))) + 1.9999;
  criatura.constitucion = (num - Math.sqrt(Math.random() * Math.pow(num, 2))) + 1.9999;
  criatura.defensa = (num - Math.sqrt(Math.random() * Math.pow(num, 2))) + 1.9999;
  criatura.reaccion = (num - Math.sqrt(Math.random() * Math.pow(num, 2))) + 1.9999;

  const media = criatura.fuerza + criatura.magia + criatura.agilidad + criatura.reflejos + criatura.constitucion + criatura.defensa + criatura.reaccion;
  criatura.media = media;

  criatura.xp = 0;
  criatura.edad = now - time;

  let clase = "";
  if (criatura.fuerza * 1.2 > criatura.magia) {
    if (criatura.constitucion * 1.2 > criatura.fuerza) {
      clase = "barbaro";
    } else {
      clase = "arquero";
    }
  } else {
    clase = "mago";
  }

  criatura.clases = clase + ":100;";
  return criatura;
}

export function setEvol(criatura, num = 10) {
  let evolucion;

  try {
    evolucion = criatura.evolucion && JSON.parse(criatura.evolucion);
  } catch (e) {
    //
  }

  if (evolucion) {
    evolucion.shift();
  } else {
    evolucion = [];
    for (let i = 0; i < num; i++) {
      evolucion.push({});
    }
  }

  return evol(criatura, evolucion);
}

export function evol(criatura, evolucion: any[]) {
  const evol: any = {};

  evol.fu = criatura.fuerza;
  evol.ma = criatura.magia;
  evol.ag = criatura.agilidad;
  evol.rf = criatura.reflejos;
  evol.co = criatura.constitucion;
  evol.df = criatura.defensa;
  evol.rc = criatura.reaccion;
  evol.fr = criatura.frescura;
  evol.mo = criatura.moral;
  evol.xp = criatura.xp;

  evolucion.push(evol);
  criatura.evolucion = JSON.stringify(evolucion);

  return criatura;
}

export function nombre(num: number): string {
  //http://www.wizards.com
  let nombres;
  let apellidos;

  switch (num) {
    case 0: //humano
      nombres = ["Aquiles", "Hector", "Hércules", "Heracles", "Jasón", "Teseo", "Filemón", "Orfeo", "Ulises", "Agamenón", "Milciades", "Temístocles", "Leónidas", "Pausanias", "Minos"];
      apellidos = ["Tigersoul", "Shieldheart", "Droverson", "Shieldheart", "Arroway", "Pegason", "Wyvernjack", "Swordhand", "Chorster", "Urthadar"];

      break;
    case 1: //goblin
      nombres = ["Ricendithas", "Zanhorn", "Ricfire", "Jamroar", "Yenkas", "Wallannan", "Xavtumal", "Jamdak", "Vicril", "Norroar", "Shalannan", "Norlamin", "Petaver", "Thoice", "Frulamin"];
      apellidos = ["Laughshield", "Goblinsfoe", "Gladdenstone", "Homeforger", "Lightouch", "Beestinger", "Goldweaver", "Shortankard", "Alerteyes", "Mongothsbeard", "Trickfoot", "Cupshigh"];

      break;
    case 2: //muerto
    default:
      nombres = ["Keveak", "Petgretor", "Frunan", "Otirry", "Seaward", "Elneiros", "Seanan", "Zanice", "Xavkul", "Cruamros", "Norril", "Walnan", "Marroar", "Thokul", "Minos", "Adoril"];
      apellidos = ["Wolfswift", "Falconsflight", "Spelloyal", "Dragonsbane", "Loyalar", "Waveharp", "Droverson", "Milner", "Spelloyal"];
  }

  const nombreIndex = Math.floor(Math.random() * nombres.length)
  const nombre = nombres[nombreIndex];
  if (!nombre) throw "!nombre";

  const apellidoIndex = Math.floor(Math.random() * apellidos.length);
  const apellido = apellidos[apellidoIndex];
  if (!apellido) throw "!apellido";

  return nombre + " " + apellido;
}

export function xpClases(clasesString: string, clase: string): string {
  const entries: { cname: string; pct: number }[] = [];
  let nuevo = true;

  if (clasesString) {
    const parts = clasesString
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const part of parts) {
      const [cname, rawVal] = part.split(":");
      const pct = Number(rawVal);
      if (!cname || !Number.isFinite(pct)) continue;
      entries.push({ cname, pct });
    }

    const totalClasses = Math.max(1, entries.length);
    for (const item of entries) {
      if (item.cname === clase) {
        item.pct = Math.min(100, Math.round((item.pct + 10) * 10) / 10);
        nuevo = false;
      } else {
        item.pct = Math.max(0, Math.round((item.pct - 10 / totalClasses) * 10) / 10);
      }
    }
  }

  if (nuevo && clase) {
    entries.push({ cname: clase, pct: 10 });
  }

  entries.sort((a, b) => b.pct - a.pct);
  return entries.length ? entries.map((e) => `${e.cname}:${e.pct}`).join(";") + ";" : "";
}

export async function crearCriatura(usuarioId: string): Promise<Criatura> {
  const criatura: any = randomCriatura({}, 15, 20, 5);

  if (Math.random() * 4 < 3) {
    delete criatura.elemento;
  }

  if (Math.random() * 4 < 3) {
    delete criatura.mutacion;
  }

  const precio = await precioCriatura(criatura);

  criatura.id = criatura.id || v4();
  criatura.precio = precio;
  criatura.usuario = usuarioId;
  criatura.esAcademia = 0;

  const criaturaDoc = await CriaturaModel.create(criatura);
  const saved = criaturaDoc.toJSON() as Criatura;
  saved.id = saved.id || criatura.id;
  return saved;
}

export async function crearCriaturaMazmorra() {
  let criatura: any = {};
  criatura = randomCriatura(criatura, 20, 20, 5);

  if (Math.random() * 4 < 3) {
    delete criatura.elemento;
  }
  if (Math.random() * 4 < 3) {
    delete criatura.mutacion;
  }

  let precio = Math.round((await precioCriatura(criatura)) * 0.8);
  if (precio < 50) precio = 50;

  criatura.precio = precio;
  criatura.esAcademia = 0;
  criatura.pujas = "0," + precio + ";";

  return criatura;
}

export async function crearCriaturaAcademia(usuarioId: string): Promise<Criatura> {
  const criatura: any = randomCriatura({}, 25, 17, 1);
  criatura.id = criatura.id || v4();
  criatura.clases = "";
  criatura.usuario = usuarioId;
  criatura.esAcademia = 1;
  criatura.destapes = "{}";

  const criaturaDoc = await CriaturaModel.create(criatura);
  const saved = criaturaDoc.toJSON() as Criatura;
  saved.id = saved.id || criatura.id;
  return saved;
}

export async function precioCriatura(criatura: Criatura): Promise<number> {
  // Query query = criaturaPrecioIgual(criatura, "SELECT precio");
  // let precio = (Long) query.setMaxResults(1).uniqueResult();
  let precio;

  if (!precio) {

    // query = criaturaPrecioPeor(criatura, "SELECT max(precio) ", "");
    // Object obj = query.uniqueResult();

    // if (obj) precio = obj;

    if (!precio || precio < 50) {
      precio = 50;
    }
  }

  return precio;
}

// export async function criaturaPrecioIgual(criatura, select: string) {

//   String peticion = select + " FROM CriaturaPrecio WHERE sexo = :sexo AND raza = :raza AND elemento = :elemento "
//     + "' AND mutacion = :mutacion AND fuerza = :fuerza AND magia = :magia "
//     + " AND agilidad = :agilidad AND reflejos = :reflejos AND constitucion = :constitucion "
//     + " AND defensa = :defensa AND reaccion = :reaccion AND xp = :xp";
//   //                + " AND edad = " + (int) (criatura.edad / 30);

//   Query query = session.createQuery(peticion);
//   query.setParameter("sexo", criatura.sexo);
//   query.setParameter("raza", criatura.raza);
//   query.setParameter("elemento", criatura.elemento);
//   query.setParameter("mutacion", criatura.mutacion);
//   query.setParameter("fuerza", criatura.fuerza) / 5);
//   query.setParameter("magia", criatura.magia / 5);
//   query.setParameter("agilidad", criatura.agilidad / 5);
//   query.setParameter("reflejos", criatura.reflejos / 5);
//   query.setParameter("constitucion", criatura.constitucion / 5);
//   query.setParameter("defensa", criatura.defensa / 5);
//   query.setParameter("reaccion", criatura.reaccion / 5);
//   query.setParameter("xp", criatura.xp / 5);

//   CriaturaModel.scan({
//     sexo: criatura.sexo,
//     raza: criatura.raza,
//     elemento: [criatura.elemento, ""],
//     mutacion: [criatura.mutacion, ""],
//     fuerza: { le: criatura.fuerza },
//     magia: { le: criatura.magia },
//     agilidad: { le: criatura.agilidad },
//     reflejos: { le: criatura.reflejos },
//     constitucion: { le: criatura.constitucion },
//     defensa: { le: criatura.defensa },
//     reaccion: { le: criatura.reaccion },
//     xp: { le: criatura.xp },
//   }).exec();

//   return query;
// }

export async function eliminarCriaturas(usuarioId: string): Promise<void> {
  const criaturas: any[] = await CriaturaModel.query({ usuario: usuarioId }).attributes(["id"]).all().exec();
  if (!criaturas || !criaturas.length) return;

  const criatirasIds = criaturas.map((c) => c.id).filter(Boolean);
  if (!criatirasIds.length) return;

  await batchDeleteChunked(CriaturaModel, criatirasIds);
}

export function valEntreno(num: number): number {
  if (!Number.isFinite(num)) return 0;
  if (num > 100) {
    num = 100;
  } else if (num < 0) {
    num = 0;
  }
  return num;
}

export function getEdad(edad: number): number {
  const now = Date.now();
  const time = now - (Number(edad) || now);
  const months = time / (30 * 24 * 60 * 60 * 1000);
  return Math.floor(months);
}

export function getClase(clases: string): string {
  try {
    return (clases && clases.split(";")[0].split(":")[0]) || "barbaro";
  } catch (_) {
    return "barbaro";
  }
}

export async function entreno() {
  const usuarios = await getUsuariosActivos();

  for (const usuario of usuarios) {
    const criaturas = await getCriaturasUsuario(usuario.id);

    let entrenoCfg = Object.assign({}, DEFAULT_ENTRENO);
    if (usuario.entreno) {
      try {
        entrenoCfg = sanitizeEntrenoObject(JSON.parse(usuario.entreno));
      } catch (_) {
        const fallback = JSON.stringify(DEFAULT_ENTRENO);
        await UsuarioModel.update({ id: usuario.id }, { entreno: fallback });
      }
    }

    for (const rawCriatura of criaturas) {
      try {
        let rs: any = Object.assign({}, rawCriatura);
        const edad = Math.max(16, getEdad(rs.edad));
        const entrenos: number[] = [1, 1, 1, 1, 1, 1, 1];
        const clase = getClase(rs.clases);

        if ("barbaro" === clase) {
          entrenos[0] = 2.5;
          entrenos[1] = 1;
          entrenos[2] = 1.5;
          entrenos[3] = 1;
          entrenos[4] = 2;
          entrenos[5] = 0.5;
          entrenos[6] = 1.5;
        } else if ("arquero" === clase) {
          entrenos[0] = 2;
          entrenos[1] = 1;
          entrenos[2] = 2.5;
          entrenos[3] = 1.5;
          entrenos[4] = 0.5;
          entrenos[5] = 1;
          entrenos[6] = 1.5;
        } else if ("mago" === clase) {
          entrenos[0] = 1;
          entrenos[1] = 2.5;
          entrenos[2] = 2;
          entrenos[3] = 0.5;
          entrenos[4] = 1;
          entrenos[5] = 1.5;
          entrenos[6] = 1.5;
        } else if ("paladin" === clase) {
          entrenos[0] = 1;
          entrenos[1] = 1.5;
          entrenos[2] = 0.5;
          entrenos[3] = 2;
          entrenos[4] = 2.5;
          entrenos[5] = 1;
          entrenos[6] = 1.5;
        } else if ("shinobi" === clase) {
          entrenos[0] = 1.5;
          entrenos[1] = 0.5;
          entrenos[2] = 1;
          entrenos[3] = 2.5;
          entrenos[4] = 1;
          entrenos[5] = 2;
          entrenos[6] = 1.5;
        } else if ("healer" === clase) {
          entrenos[0] = 0.5;
          entrenos[1] = 2;
          entrenos[2] = 1;
          entrenos[3] = 1;
          entrenos[4] = 1.5;
          entrenos[5] = 2.5;
          entrenos[6] = 1.5;
        }

        const factor = (500.0 / (edad * edad)) / 10.0;
        const fuerza = valEntreno((Number(rs.fuerza) || 0) + entrenoCfg.fuerza * factor * entrenos[0]);
        const magia = valEntreno((Number(rs.magia) || 0) + entrenoCfg.magia * factor * entrenos[1]);
        const agilidad = valEntreno((Number(rs.agilidad) || 0) + entrenoCfg.agilidad * factor * entrenos[2]);
        const reflejos = valEntreno((Number(rs.reflejos) || 0) + entrenoCfg.reflejos * factor * entrenos[3]);
        const constitucion = valEntreno((Number(rs.constitucion) || 0) + entrenoCfg.constitucion * factor * entrenos[4]);
        const defensa = valEntreno((Number(rs.defensa) || 0) + entrenoCfg.defensa * factor * entrenos[5]);
        const reaccion = valEntreno((Number(rs.reaccion) || 0) + entrenoCfg.reaccion * factor * entrenos[6]);

        rs.fuerza = fuerza;
        rs.magia = magia;
        rs.agilidad = agilidad;
        rs.reflejos = reflejos;
        rs.constitucion = constitucion;
        rs.defensa = defensa;
        rs.reaccion = reaccion;
        rs.media = fuerza + magia + agilidad + reflejos + constitucion + defensa + reaccion;

        const precio = await precioCriatura(rs);
        rs.precio = precio;
        rs = setEvol(rs);

        await CriaturaModel.update(
          { id: rs.id },
          {
            fuerza,
            magia,
            agilidad,
            reflejos,
            constitucion,
            defensa,
            reaccion,
            media: rs.media,
            precio,
            evolucion: rs.evolucion,
          }
        );
      } catch (err) {
        console.error("entreno creature update err", rawCriatura && rawCriatura.id, err);
      }
    }
  }
}

export async function asignarMuertes(muertes: string) {
  if (!muertes) return;
  const pairs = muertes
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  for (const entry of pairs) {
    const [killerId, victimId] = entry.split(":");
    if (killerId) {
      const asesinoDoc = await CriaturaModel.get(killerId);
      if (asesinoDoc) {
        const asesino = asesinoDoc.toJSON();
        const bajas = (Number(asesino.bajas) || 0) + 1;
        await CriaturaModel.update({ id: asesino.id }, { bajas });
      }
    }
    if (victimId) {
      const victimaDoc = await CriaturaModel.get(victimId);
      if (victimaDoc) {
        const victima = victimaDoc.toJSON();
        const muertesCount = (Number(victima.muertes) || 0) + 1;
        await CriaturaModel.update({ id: victima.id }, { muertes: muertesCount });
      }
    }
  }
}

export async function destapar(alineacionLocal: any[], alineacionVisitante: any[]) {
  if (Array.isArray(alineacionLocal)) {
    for (const local of alineacionLocal) {
      if (!local || !local.id) continue;
      const criatura = await CriaturaModel.get(local.id);
      await destaparValorCriatura(criatura);
    }
  }
  if (Array.isArray(alineacionVisitante)) {
    for (const visitante of alineacionVisitante) {
      if (!visitante || !visitante.id) continue;
      const criatura = await CriaturaModel.get(visitante.id);
      await destaparValorCriatura(criatura);
    }
  }
}

async function destaparValorCriatura(criaturaDoc: any) {
  if (!criaturaDoc) return;
  const criatura =
    typeof criaturaDoc.toJSON === "function" ? criaturaDoc.toJSON() : criaturaDoc;
  if (!criatura || !criatura.id) return;

  let destapes: Record<string, any> = {};
  if (criatura.destapes && typeof criatura.destapes === "string") {
    try {
      const parsed = JSON.parse(criatura.destapes);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        destapes = parsed;
      }
    } catch (_) {}
  }

  const ocultos: string[] = [];
  if (!destapes.fu) ocultos.push("fu");
  if (!destapes.ma) ocultos.push("ma");
  if (!destapes.ag) ocultos.push("ag");
  if (!destapes.rf) ocultos.push("rf");
  if (!destapes.co) ocultos.push("co");
  if (!destapes.df) ocultos.push("df");
  if (!destapes.rc) ocultos.push("rc");
  if (!destapes.mut) ocultos.push("mut");
  if (!destapes.ele) ocultos.push("ele");

  if (ocultos.length > 0) {
    const index = Math.floor(Math.random() * ocultos.length);
    const oculto = ocultos[index];
    destapes.ultima = oculto;

    if (oculto === "fu") {
      const count = Number(destapes.desFu) || 0;
      destapes.desFu = count + 1;
      destapes.fu = Math.round(calculoDestape(Number(criatura.fuerza) || 0, count));
    } else if (oculto === "ma") {
      const count = Number(destapes.desMa) || 0;
      destapes.desMa = count + 1;
      destapes.ma = Math.round(calculoDestape(Number(criatura.magia) || 0, count));
    } else if (oculto === "ag") {
      const count = Number(destapes.desAg) || 0;
      destapes.desAg = count + 1;
      destapes.ag = Math.round(calculoDestape(Number(criatura.agilidad) || 0, count));
    } else if (oculto === "rf") {
      const count = Number(destapes.desRf) || 0;
      destapes.desRf = count + 1;
      destapes.rf = Math.round(calculoDestape(Number(criatura.reflejos) || 0, count));
    } else if (oculto === "co") {
      const count = Number(destapes.desCo) || 0;
      destapes.desCo = count + 1;
      destapes.co = Math.round(calculoDestape(Number(criatura.constitucion) || 0, count));
    } else if (oculto === "df") {
      const count = Number(destapes.desDf) || 0;
      destapes.desDf = count + 1;
      destapes.df = Math.round(calculoDestape(Number(criatura.defensa) || 0, count));
    } else if (oculto === "rc") {
      const count = Number(destapes.desRc) || 0;
      destapes.desRc = count + 1;
      destapes.rc = Math.round(calculoDestape(Number(criatura.reaccion) || 0, count));
    } else if (oculto === "mut") {
      destapes.mut = Math.random() * 4 >= 3 && criatura.mutacion ? criatura.mutacion : "none";
    } else if (oculto === "ele") {
      destapes.ele = Math.random() * 4 >= 3 && criatura.elemento ? criatura.elemento : "none";
    }

    await CriaturaModel.update({ id: criatura.id }, { destapes: JSON.stringify(destapes) });
  }
}

function calculoDestape(atr: number, des: number): number {
  const safeDes = Number(des) || 0;
  return (Math.random() * atr) / (1 + 1 / (safeDes + 1)) + 1;
}