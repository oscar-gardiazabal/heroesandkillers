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
  const divisiones = await DivisionModel.scan().attributes(["division"]).exec();
  const divisionesArr = divisiones.map(d => d.division);
  return Math.max(...divisionesArr);
}

export function posicion0Division(division: number): number {
  let posRelativa = 1;
  for (let i = 0; i < division - 1; i++) {
    posRelativa = posRelativa - (leagueUsers * (Math.pow(subDiv, i)));
  }
  return posRelativa;
}

export function divisionAbsolutaByPosicion(posicion: number) {
  let division = 0;
  let superior = true;
  let resultado = 0;

  while (superior == true) {
    division++;

    for (let i = 0; i < division; i++) {
      resultado = leagueUsers * (Math.pow(subDiv, i));
    }

    if (resultado >= posicion) {
      superior = false;
    }
  }
  return division;
}

export function numUsuariosDivision(division: number) {
  return leagueUsers * (Math.pow(subDiv, division - 1));
}

export async function subDivision(division: number, posRelativa: number): Promise<Division> {

  let subDivision: number;
  const posLista = ((posRelativa - 1) / Math.pow(subDiv, division - 1));
  const subDivisionRelativa = (posRelativa - posLista * Math.pow(subDiv, division - 1));

  let subDivisionesAnteriores = 0;
  for (let i = 1; i < division; i++) {
    subDivisionesAnteriores = subDivisionesAnteriores + Math.pow(subDiv, i - 1);
  }

  if (subDivisionesAnteriores > 0) {
    subDivision = subDivisionesAnteriores + subDivisionRelativa;
  } else {
    subDivision = 1;
  }

  return await getDivision(subDivision);
}

export function posicionAbsoluta(divisionRelativa: number, posicionLiga: number): number {

  let division = 0;
  let resultado = 0;
  let posicion = 0;
  let siguiente = true;
  while (siguiente == true) {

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
  let subDivisionesAnteriores = 0;
  for (let i = 1; i <= division; i++) {
    subDivisionesAnteriores = subDivisionesAnteriores + Math.pow(subDiv - 1, i - 1);
  }
  return subDivisionesAnteriores;
}

export function divisionAbsoluta(subdivision: number): number {
  let division = 0;
  let resultado = 0;
  let siguiente = true;

  while (siguiente) {
    division++;
    if (resultado + Math.pow(subDiv, division) > subdivision) {
      siguiente = false;
    } else {
      resultado = resultado + Math.pow(subDiv, division);
    }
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
  if (usuarios > 0 && usuarios < leagueUsers) {
    const add = leagueUsers - usuarios;

    for (let i = 0; i < add; i++) {
      const posicion = posicion0Division(div) + usuarios + i;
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
        crearCriatura(usuarioId);
      }
      for (let k = 0; k < 10; k++) {
        crearCriaturaAcademia(usuarioId);
      }
    }
  }
}

export async function usuarioDivision(usuarioId: string): Promise<number> {
  const usuarioDoc = await UsuarioModel.get(usuarioId);
  const usuario = usuarioDoc.toJSON() as Usuario;
  return usuario.division;
}