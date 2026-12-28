import { Batalla } from "@/models/batalla";

import { getUsuario, copaLiga } from "@/services/usuario";

import {
  crearBatallasCalendario,
  crearBatallasRepesca,
  getBatallasDivision,
  getBatallasUsuario
} from "@/services/batalla";

export async function getCalendario(usuarioId: string): Promise<Batalla[]> {
  const yo = await getUsuario(usuarioId);
  if (!yo) return [];
  return await getBatallasUsuario(yo.division, yo.id);
}

export async function getCalendarioDivision(div: number): Promise<Batalla[] | undefined> {
  const now = Math.floor(Date.now() / 1000);
  const calendario = await cargarCalendario(div);

  if (!calendario.length) {
    const created = await crearBatallasCalendario(div, false);
    if (!created) return [];
    return await cargarCalendario(div);
  }

  const futuras = calendario.filter((b) => Number(b.fecha || 0) > now);
  const sinCalcular = calendario.filter((b) => !b.calculos);

  // Never discard an active season while any battle is still future or awaiting calculation.
  if (!futuras.length && !sinCalcular.length) {
    const repesca = calendario.filter((b) => "repesca" === b.tipo);
    if (!repesca.length) {
      await copaLiga(div);
      const createdRepesca = await crearBatallasRepesca(div);
      if (createdRepesca) {
        return await cargarCalendario(div);
      }
    }

    const created = await crearBatallasCalendario(div, true);
    if (!created) return [];
    return await cargarCalendario(div);
  }

  return calendario;
}

export async function cargarCalendario(div: number): Promise<Batalla[]> {
  return await getBatallasDivision(div);
}