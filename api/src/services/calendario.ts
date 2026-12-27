import { Batalla } from "@/models/batalla";

import { getUsuario } from "@/services/usuario";

import {
  crearBatallasCalendario,
  crearBatallasRepesca,
  getBatallasDivision,
  getBatallasUsuario
} from "@/services/batalla";

export async function getCalendario(usuarioId: string): Promise<Batalla[]> {
  console.log("calendario getCalendario", usuarioId);

  const yo = await getUsuario(usuarioId);
  if (!yo) throw "!yo";

  const calendario = await getBatallasUsuario(yo.division, yo.id);

  // for (const batalla of calendario) {
  //   delete batalla.eqLocId;
  //   delete batalla.eqVisId;
  //   delete batalla.division;
  //   batalla.res2 = "";
  //   batalla.res3 = "";
  //   // batalla.res = "";
  // }

  return calendario;
}

export async function getCalendarioDivision(div: number): Promise<Batalla[] | undefined> {
  console.log("calendario getCalendarioDivision", div)
  const now = Math.floor(Date.now() / 1000);

  const calendario = await cargarCalendario(div);

  const pendientes = calendario.filter(b => b.fecha > now);

  if (!pendientes.length) {
    console.log("no hay batallas pendientes por calcular");

    const repesca = calendario.filter(b => "repesca" == b.tipo);

    // if need repesca
    if (!repesca.length && calendario.length) {
      await crearBatallasRepesca(div);
      return await cargarCalendario(div);
    }

    const created = await crearBatallasCalendario(div);
    if (!created) return [];
    return await cargarCalendario(div);
  }

  return calendario;
}

export async function cargarCalendario(div: number): Promise<Batalla[]> {
  console.log("calendario cargarCalendario", div);

  let pendientes = false;
  let repesca = false;
  let batallas = false;

  const calendario = await getBatallasDivision(div);

  console.log("calendario.length = " + calendario.length);
  for (const batalla of calendario) {

    // delete batalla.eqLocId;
    // delete batalla.eqVisId;
    // batalla.alinLoc = "";
    // batalla.alinVis = "";
    // batalla.res2 = "";
    // batalla.res3 = "";

    // delete batalla.res; //prueba

    if (!pendientes && !batalla.calculos) {
      console.log("pendientes = true");
      pendientes = true;
    }

    if (!repesca && "repesca" == batalla.tipo) {
      console.log("repesca = true");
      repesca = true;
    }

    batallas = true;
  }

  console.log("batallas", batallas)
  return calendario;
}