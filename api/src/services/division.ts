import UsuarioModel, { Usuario } from "@/models/usuario";
import DivisionModel, { Division } from "@/models/division";
import { v4 } from "uuid";

import { crearCriatura, crearCriaturaAcademia } from "@/services/criaturas"

const subDiv = 3;
const leagueUsers = 10;

export async function getDivision(division: number): Promise<Division> {
  const divisionDoc = await DivisionModel.get(division as any);
  if (divisionDoc) {
    return divisionDoc.toJSON() as any;
  }

  const createdDoc = await DivisionModel.create({ division });
  return createdDoc.toJSON() as any;
}

export async function getDivisiones(): Promise<number> {
  const divisiones = await numSubDivisiones();
  return divisiones;
}

export async function numSubDivisiones(): Promise<number> {
  const divisiones = await DivisionModel.scan().attributes(["division"]).all().exec();
  const divisionesArr = (divisiones || [])
    .map((d: any) => Number(d.division))
    .filter((n: number) => Number.isFinite(n) && n > 0);
  return divisionesArr.length ? Math.max(...divisionesArr) : 1;
}

export function posicion0Division(division: number): number {
  let posRelativa = 1;
  for (let i = 0; i < division - 1; i++) {
    posRelativa = posRelativa + leagueUsers * Math.pow(subDiv, i);
  }
  return posRelativa;
}

export function divisionAbsolutaByPosicion(posicion: number): number {
  let division = 1;
  let acumulado = leagueUsers;
  while (acumulado < posicion) {
    division++;
    acumulado += leagueUsers * Math.pow(subDiv, division - 1);
  }
  return division;
}

export function numUsuariosDivision(division: number) {
  return leagueUsers * Math.pow(subDiv, Math.max(0, division - 1));
}

export async function subDivision(division: number, posRelativa: number): Promise<Division> {
  const numSub = Math.pow(subDiv, Math.max(0, division - 1));
  const idx = Math.max(0, Math.floor(posRelativa));
  const subRelativa = (idx % numSub) + 1;
  const anteriores = subDivisionesAnteriores(division);
  const subId = anteriores > 0 ? anteriores + subRelativa : 1;
  return await getDivision(subId);
}

export function posicionAbsoluta(divisionRelativa: number, posicionLiga: number): number {
  let division = 0;
  let resultado = 0;
  let posicion = 0;
  let siguiente = true;
  while (siguiente) {
    if (resultado + Math.pow(subDiv, division) >= divisionRelativa) {
      siguiente = false;
    } else {
      resultado = resultado + Math.pow(subDiv, division);
      posicion = posicion + leagueUsers * Math.pow(subDiv, division);
    }
    division++;
  }

  const subdivisiones = subDivisiones(division);
  const subdivision = divisionRelativa - resultado;
  posicion = posicion + (posicionLiga - 1) * subdivisiones + subdivision;

  return posicion;
}

export function subDivisiones(division: number): number {
  return Math.pow(subDiv, Math.max(0, division - 1));
}

export function divisionAbsoluta(subdivision: number): number {
  let division = 1;
  let acumulado = 1;
  while (acumulado < subdivision) {
    division++;
    acumulado += Math.pow(subDiv, division - 1);
  }
  return division;
}

export function subDivisionRelativa(subdivision: number): number {
  const divAbs = divisionAbsoluta(subdivision);
  const subDivAnt = subDivisionesAnteriores(divAbs);
  return subdivision - subDivAnt;
}

export function subDivisionesAnteriores(divAbs: number): number {
  let subDivAnt = 0;
  for (let i = 1; i < divAbs; i++) {
    subDivAnt = subDivAnt + subDivisiones(i);
  }
  return subDivAnt;
}

export async function checkDivision(div: number, usuarios: number): Promise<void> {
  await getDivision(div);
  if (usuarios >= 0 && usuarios < leagueUsers) {
    const add = leagueUsers - usuarios;
    const creaturePromises: Promise<any>[] = [];

    for (let i = 0; i < add; i++) {
      const posicion = posicionAbsoluta(div, usuarios + i + 1);
      const usuarioId = v4();
      await UsuarioModel.create({
        id: usuarioId,
        division: div,
        div,
        username: "bot_" + posicion,
        puntos: "0,0-0",
        posicion,
        activo: 0
      });

      for (let j = 0; j < 10; j++) {
        creaturePromises.push(crearCriatura(usuarioId));
      }
      for (let k = 0; k < 10; k++) {
        creaturePromises.push(crearCriaturaAcademia(usuarioId));
      }
    }

    await Promise.all(creaturePromises);
  }
}

export async function usuarioDivision(usuarioId: string): Promise<number> {
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) return 1;
  const usuario = usuarioDoc.toJSON() as Usuario;
  return usuario.division || 1;
}