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

export async function getEquipo(usuarioId: string) {

  comprobarEntreno(usuarioId);
  const equipo = await getCriaturasUsuario(usuarioId) as any[];

  for (const criatura of equipo) {
    delete criatura.usuario;
    delete criatura.fuerza;
    delete criatura.magia;
    delete criatura.agilidad;
    delete criatura.reflejos;
    delete criatura.constitucion;
    delete criatura.defensa;
    delete criatura.reaccion;
    delete criatura.xp;
  }

  return equipo;
}

export async function getCriaturasUsuario(usuarioId: string): Promise<Criatura[]> {
  const criaturas = await CriaturaModel.query({ usuario: usuarioId }).exec();
  return criaturas as any[];
}

export async function comprobarEntreno(editorId) {
  const date = new Date();
  const time = date.getTime();
  const dias = (time / 86400000);

  const tiempo = await loadTiempo("entreno")
  const fechaEntreno = tiempo.dia;

  if (fechaEntreno < dias - 7) {
    if ("reservado" != tiempo.estado) {

      tiempo.estado = "reservado";
      tiempo.editorId = editorId;
      await TiempoModel.update({ nombreId: "entreno" }, { estado: "reservado", editorId: String(editorId) });

      await entrenar(editorId);

      const hoy = new Date().getTime() / (24 * 60 * 60 * 1000);
      const dia = hoy + 2;

      tiempo.estado = "";
      tiempo.dia = dia;
      await TiempoModel.update({ nombreId: "entreno" }, { estado: "", dia });
    }
  }
}

export async function entrenar(editorId: number) {
  const tiempo = await loadTiempo("entreno");

  if (tiempo.editorId == editorId) {
    await entreno();
    //llenarMazmorras();
  }
}

export async function getEquipoAcademia(usuarioId: string) {
  const equipoAcademia = await getAcademiaUsuario(usuarioId) as any[];

  for (const criatura of equipoAcademia) {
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
  }

  return equipoAcademia;
}

export async function getAcademiaUsuario(usuarioId: string): Promise<Criatura[]> {

  let lista = await CriaturaModel.query({ usuario: usuarioId }).exec();

  if (lista.length < 10) {
    const promises: any[] = [];
    for (let i = 0; i < 10 - lista.length; i++) {
      promises.push(crearCriaturaAcademia(usuarioId));
    }

    const creadas = await Promise.all(promises);
    return [...(lista as any[]), ...creadas] as any[];
  }

  return lista as any[];
}

export async function guardarEquipo(usuarioId: string, tipo?: "academia") {
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  const usuario: Usuario = usuarioDoc.toJSON() as any;

  let equipo = await CriaturaModel.query({ usuario: usuarioId }).exec() as any as Criatura[];
  if (!equipo || !equipo.length) {
    const createPromises: any[] = [];
    for (let j = 0; j < 10; j++) {
      createPromises.push(crearCriatura(usuarioId));
    }
    equipo = await Promise.all(createPromises) as any as Criatura[];
  }
  const rawAlin = tipo === "academia" && usuario.alinAcad ? usuario.alinAcad : usuario.alin;

  let alineacion: any[] = [];

  if (rawAlin) {
    try {
      const parsed = JSON.parse(rawAlin);
      if (Array.isArray(parsed)) {
        alineacion = parsed;
      } else if (parsed && typeof parsed === "object") {
        alineacion = Object.entries(parsed).map(([cid, cfg]: [string, any]) => ({
          id: cid,
          posicion: Number((cfg && cfg.x) || 0) * 5 + Number((cfg && cfg.y) || 0),
          clase: (cfg && cfg.clase) || "barbaro",
          actitud: (cfg && cfg.actitud) || "moderado",
        }));
      }
    } catch (e) { }
  }

  const ids: any[] = [];
  const posiciones: any[] = [];

  let id;
  let posicion;
  let actitud;
  let clase;

  const promises: any[] = [];

  for (let i = 0; i < alineacion.length && promises.length < 5; i++) {
    id = alineacion[i].id;
    if (!id || !equipo.some(c => c.id === id)) continue;
    ids.push(id);
    posicion = Number(alineacion[i].posicion) || 0;
    posiciones.push(posicion);
    clase = alineacion[i].clase || "barbaro";
    actitud = alineacion[i].actitud || "moderado";

    promises.push(criaturasBatalla(tipo, id, posicion, actitud, clase));
  }

  const criaturas = await Promise.all(promises);

  // INICIO DE ASIGNACION ALINEACION AUTOMATICO
  let idList: any[] = [];
  let posicionList: any[] = [];

  for (let i = 0; i < ids.length; i++) {
    idList.push(ids[i]);
  }
  for (let i = 0; i < posiciones.length; i++) {
    posicionList.push(posiciones[i]);
  }

  let contador;
  let asignado;
  let posicionVacia;

  while (criaturas.length < 5) {

    asignado = false;
    id = 0;
    posicion = 0;

    for (let j = 0; j < 15; j++) { //asignar posicion
      posicionVacia = true;
      for (let p = 0; p < posicionList.length; p++) {
        if (posicionList[p] == j) {
          posicionVacia = false;
          p = posicionList.length;
        }
      }
      if (posicionVacia) {
        posicion = j;
        break;
      }
    }

    contador = 0;
    while (asignado == false && contador < equipo.length) {

      id = equipo[contador].id;
      asignado = true;

      for (let num = 0; num < idList.length; num++) {
        if (id == idList[num]) {
          asignado = false;
          break;
        }
      }
      contador++;
    }

    if (asignado) {
      posicionList.push(posicion);
      idList.push(id);
      let claseFuerte;
      try {
        const eqItem = equipo[contador - 1];
        claseFuerte = eqItem && eqItem.clases && eqItem.clases.split(";")[0].split(":")[0];
        if (!claseFuerte) {
          claseFuerte = "barbaro";
        }
      } catch (e) {
        claseFuerte = "barbaro";
      }

      const criatura = await criaturasBatalla(tipo, id, posicion, "moderado", claseFuerte)
      criaturas.push(criatura);
    } else {
      break;
    }
  }

  // for (const criatura of criaturas) {
  //   delete criatura.usuario;
  // }

  return criaturas;
}

export async function criaturasBatalla(tipo, id, posicion, actitud, clase) {
  const criaturaDoc: any = await CriaturaModel.get(id);
  const criatura: any = criaturaDoc && typeof criaturaDoc.toJSON === "function" ? criaturaDoc.toJSON() : criaturaDoc;

  criatura.clases = xpClases(criatura.clases, clase);

  criatura.xp = (criatura.xp || 0) + 0.3;
  criatura.frescura = (criatura.frescura || 100) - 5;
  criatura.batallas = (criatura.batallas || 0) + 1;
  // update(criatura);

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
  evol.co = criatura.contitucion;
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

  let clases: string[] = [];
  let nuevasClases = "";
  let nuevo = true;

  if (clasesString != null && clasesString != "") {
    clases = clasesString.split(";");

    //cambiar clases
    for (let i = 0; i < clases.length; i++) {
      const clasePorcentaje = clases[i].split(":")[0];
      let porcentaje = Number(clases[i].split(":")[1]);

      if (clase == clasePorcentaje) {
        porcentaje = porcentaje + 10;
        if (porcentaje > 100) {
          porcentaje = 100;
        }
        nuevo = false;
      } else {
        porcentaje = porcentaje - 10 / clases.length;
        if (porcentaje < 0) {
          porcentaje = 0;
        }
      }

      clases[i] = clasePorcentaje + ":" + porcentaje;
    }
  }

  if (nuevo) {
    clases.push(clase + ":10;")
  } else {
    //ordenar clases        
    for (let i = 0; i < clases.length; i++) {
      for (let j = 0; j < clases.length; j++) {
        if (Number(clases[i].split(":")[1]) > Number(clases[j].split(":")[1])) {
          const nexo = clases[i];
          clases[i] = clases[j];
          clases[j] = nexo;
        }
      }
    }
  }

  //montar string
  for (let i = 0; i < clases.length; i++) {
    nuevasClases = nuevasClases + clases[i] + ";";
  }

  return nuevasClases;
}

export async function crearCriatura(usuarioId: string): Promise<Criatura> {

  let criatura = randomCriatura({}, 15, 20, 5);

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

  const criaturaDoc = await CriaturaModel.create(criatura);
  const saved = criaturaDoc.toJSON() as Criatura;
  saved.id = saved.id || criatura.id;
  return saved;
}

// export async function crearCriatura(date) {
//   const criatura = crearCriaturaMazmorra();
//   criatura.tiempoVenta = date;
//   return await CriaturaModel.create(criatura);
// }

export async function crearCriaturaMazmorra() {

  let criatura: any = {};
  criatura = randomCriatura(criatura, 20, 20, 5);

  if (Math.random() * 4 < 3) {
    delete criatura.elemento;
  }
  if (Math.random() * 4 < 3) {
    delete criatura.mutacion;
  }


  let precio = await precioCriatura(criatura) * 0.8;
  if (precio < 50) precio = 50;

  criatura.pujas = "0," + precio + ";";

  return criatura;
}

export async function crearCriaturaAcademia(usuarioId: string): Promise<Criatura> {
  let criatura = randomCriatura({}, 25, 17, 1);
  criatura.id = criatura.id || v4();
  criatura.clases = "";
  criatura.usuario = usuarioId;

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
  // await CriaturaModel.delete({ usuario: usuarioId })

  const criaturas: any[] = await CriaturaModel.scan({ usuario: usuarioId }).attributes(["id"]).exec();
  if (!criaturas || !criaturas.length) return;

  const criatirasIds = criaturas.map(c => c.id);
  if (!criatirasIds || !criatirasIds.length) return;

  await batchDeleteChunked(CriaturaModel, criatirasIds);
}

export function valEntreno(num: number): number {
  if (num > 100) {
    num = 100;
  } else if (num < 0) {
    num = 0;
  }
  return num;
}

export function getEdad(edad: number): number {
  const now = (new Date()).getTime();
  const time = now - edad;
  const months = time / (30 * 24 * 60 * 60 * 1000);
  return Math.floor(months)
}

export function getClase(clases: string): string {
  try {
    return clases.split(";")[0].split(":")[0];
  } catch (e) {
    return "barbaro";
  }
}

export async function entreno() {
  console.log("entreno()");

  const usuarios = await getUsuariosActivos();

  for (const usuario of usuarios) {
    console.log("entreno() en usuario " + usuario.id);
    const criaturas = await getCriaturasUsuario(usuario.id);

    let entreno;

    try {
      entreno = JSON.parse(usuario.entreno);

      for (let rs of criaturas) {

        const edad = Math.max(16, getEdad(rs.edad));

        const entrenos: number[] = [1, 1, 1, 1, 1, 1, 1];
        const clase = getClase(rs.clases);

        if ("barbaro" == clase) {
          entrenos[0] = 2.5;
          entrenos[1] = 1;
          entrenos[2] = 1.5;
          entrenos[3] = 1;
          entrenos[4] = 2;
          entrenos[5] = 0.5;
          entrenos[6] = 1.5;
        } else if ("arquero" == clase) {
          entrenos[0] = 2;
          entrenos[1] = 1;
          entrenos[2] = 2.5;
          entrenos[3] = 1.5;
          entrenos[4] = 0.5;
          entrenos[5] = 1;
          entrenos[6] = 1.5;
        } else if ("mago" == clase) {
          entrenos[0] = 1;
          entrenos[1] = 2.5;
          entrenos[2] = 2;
          entrenos[3] = 0.5;
          entrenos[4] = 1;
          entrenos[5] = 1.5;
          entrenos[6] = 1.5;
        } else if ("paladin" == clase) {
          entrenos[0] = 1;
          entrenos[1] = 1.5;
          entrenos[2] = 0.5;
          entrenos[3] = 2;
          entrenos[4] = 2.5;
          entrenos[5] = 1;
          entrenos[6] = 1.5;
        } else if ("shinobi" == clase) {
          entrenos[0] = 1.5;
          entrenos[1] = 0.5;
          entrenos[2] = 1;
          entrenos[3] = 2.5;
          entrenos[4] = 1;
          entrenos[5] = 2;
          entrenos[6] = 1.5;
        } else if ("healer" == clase) {
          entrenos[0] = 0.5;
          entrenos[1] = 2;
          entrenos[2] = 1;
          entrenos[3] = 1;
          entrenos[4] = 1.5;
          entrenos[5] = 2.5;
          entrenos[6] = 1.5;
        } else {
          console.log("error con el nombre de clase = " + clase);
        }

        const fuerza = valEntreno(rs.fuerza + entreno.fuerza * (500.0 / (edad * edad)) * entrenos[0] / 10.0);
        const magia = valEntreno(rs.magia + entreno.magia * (500.0 / (edad * edad)) * entrenos[1] / 10.0);
        const agilidad = valEntreno(rs.agilidad + entreno.agilidad * (500.0 / (edad * edad)) * entrenos[2] / 10.0);
        const reflejos = valEntreno(rs.reflejos + entreno.reflejos * (500.0 / (edad * edad)) * entrenos[3] / 10.0);
        const constitucion = valEntreno(rs.constitucion + entreno.constitucion * (500.0 / (edad * edad)) * entrenos[4] / 10.0);
        const defensa = valEntreno(rs.defensa + entreno.defensa * (500.0 / (edad * edad)) * entrenos[5] / 10.0);
        const reaccion = valEntreno(rs.reaccion + entreno.reaccion * (500.0 / (edad * edad)) * entrenos[6] / 10.0);
        // const frescura = valEntreno(rs.getFrescura() + (((double) entreno.frescura * 3)));
        // const moral = valEntreno(rs.getMoral() + (((double) entreno.moral * 3)));

        const precio = precioCriatura(rs);
        rs.precio = precio;

        rs.fuerza = fuerza;
        rs.magia = magia;
        rs.agilidad = agilidad;
        rs.reflejos = reflejos;
        rs.constitucion = constitucion;
        rs.defensa = defensa;
        rs.reaccion = reaccion;
        rs.media = fuerza + magia + agilidad + reflejos + constitucion + defensa + reaccion;
        // rs.frescura = frescura;
        // rs.moral = moral;

        rs = setEvol(rs);

        await CriaturaModel.update(rs);
      }
    } catch (e) {
      console.log("ENTRENAMIENTO ERRONEO = " + e);
      const fallback = JSON.stringify({ fuerza: 2, magia: 2, agilidad: 2, reflejos: 2, constitucion: 2, defensa: 2, reaccion: 1 });
      await UsuarioModel.update({ id: usuario.id }, { entreno: fallback });
    }
  }
}


export async function asignarMuertes(muertes: string) {
  console.log("asignarMuertes");
  const arrayMuertes = muertes.split(",");

  if (arrayMuertes.length > 1) {
    for (let i = 0; i < arrayMuertes.length - 1; i++) {
      const muerte = arrayMuertes[i].split(":");

      const asesinoDoc = await CriaturaModel.get(muerte[0]);
      if (asesinoDoc) {
        const asesino = asesinoDoc.toJSON();
        const bajas = (asesino.bajas || 0) + 1;
        await CriaturaModel.update({ id: asesino.id }, { bajas });
      }

      const victimaDoc = await CriaturaModel.get(muerte[1]);
      if (victimaDoc) {
        const victima = victimaDoc.toJSON();
        const muertesCount = (victima.muertes || 0) + 1;
        await CriaturaModel.update({ id: victima.id }, { muertes: muertesCount });
      }
    }
  }
}

export async function destapar(alineacionLocal, alineacionVisitante) {
  if (alineacionLocal) {
    for (const local of alineacionLocal) {
      const criatura = await CriaturaModel.get(local.id);
      destaparValorCriatura(criatura);
    }
  }
  if (alineacionVisitante) {
    for (const visitante of alineacionVisitante) {
      const criatura = await CriaturaModel.get(visitante.id);
      destaparValorCriatura(criatura);
    }
  }
}

function destaparValorCriatura(criatura) {
  const destapes: any = JSON.parse(criatura.destapes) || {};
  const ocultos: any[] = [];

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

    if (oculto.equals("fu")) {
      destapes.fu = calculoDestape(criatura.getFuerza(), destapes.desFu);
    } else if ("ma" == oculto) {
      destapes.ma = calculoDestape(criatura.getMagia(), destapes.desMa);
    } else if ("ag" == oculto) {
      destapes.ag = calculoDestape(criatura.getAgilidad(), destapes.desAg);
    } else if ("rf" == oculto) {
      destapes.rf = calculoDestape(criatura.getReflejos(), destapes.desRf);
    } else if ("co" == oculto) {
      destapes.co = calculoDestape(criatura.getConstitucion(), destapes.desCo);
    } else if ("df" == oculto) {
      destapes.df = calculoDestape(criatura.getDefensa(), destapes.desDf);
    } else if ("rc" == oculto) {
      destapes.rc = calculoDestape(criatura.getReaccion(), destapes.desRc);
    } else if ("mut" == oculto) {
      if (Math.random() * 4 >= 3) {
        destapes.mut = criatura.getMutacion();
      } else {
        destapes.mut = "none";
      }
    } else if ("ele" == oculto) {
      if (Math.random() * 4 >= 3) {
        destapes.ele = criatura.getElemento();
      } else {
        destapes.ele = "none";
      }
    }

    const json = JSON.stringify(destapes);
    CriaturaModel.update({ id: criatura.id }, { destapes: json })
  }
}

function calculoDestape(atr: number, des: number): number {
  return (Math.random() * atr / (1 + 1 / (des + 1))) + 1;
}