import * as dynamoose from 'dynamoose';
import express from 'express';

import { getCriaturasUsuario, crearCriatura, getAcademiaUsuario } from "@/services/criaturas";
import { ensureUsuarioId } from "@/services/usuario";

import UsuarioModel, { Usuario } from '@/models/usuario';
import CriaturaModel, { Criatura } from '@/models/criatura';
import TraspasoModel from '@/models/traspaso';

const router = express.Router();

router.get("/usuario", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  let equipo = await getCriaturasUsuario(usuarioId);

  if (equipo && !equipo.length) {
    const promises: Promise<any>[] = [];
    for (let j = 0; j < 10; j++) {
      promises.push(crearCriatura(usuarioId));
    }
    await Promise.all(promises);
    equipo = await getCriaturasUsuario(usuarioId);
  }

  res.send(equipo);
});

router.get("/usuario/:usuarioId", async function (req, res) {
  const usuarioId = req.params.usuarioId;
  const targetUser = await UsuarioModel.get(usuarioId);
  if (!targetUser) {
    return res.send([]);
  }

  let equipo = await getCriaturasUsuario(usuarioId);

  if (equipo && !equipo.length) {
    const promises: Promise<any>[] = [];
    for (let j = 0; j < 10; j++) {
      promises.push(crearCriatura(usuarioId));
    }
    await Promise.all(promises);
    equipo = await getCriaturasUsuario(usuarioId);
  }

  const redacted = equipo.map((raw: any) => {
    const criatura = Object.assign({}, raw);
    delete criatura.usuario;
    delete criatura.fuerza;
    delete criatura.magia;
    delete criatura.agilidad;
    delete criatura.reflejos;
    delete criatura.constitucion;
    delete criatura.defensa;
    delete criatura.reaccion;
    criatura.xp = 0;
    criatura.evolucion = "";
    return criatura;
  });

  res.send(redacted);
});

router.get("/academia/usuario", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const criaturas = await getAcademiaUsuario(usuarioId);
  res.send(criaturas);
});

router.post("/vender/:criaturaId", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const criaturaId = req.params.criaturaId;
  const criaturaDoc = await CriaturaModel.get(criaturaId);
  if (!criaturaDoc) {
    return res.status(404).send("Criatura no encontrada");
  }
  const criatura = criaturaDoc.toJSON() as Criatura;
  if (criatura.usuario !== usuarioId) {
    return res.status(403).send("Ya no eres dueño de esa criatura");
  }
  if (Number((criatura as any).esAcademia || 0) === 1) {
    return res.status(400).send("No puedes vender criaturas de la academia");
  }

  const mainSquad = await getCriaturasUsuario(usuarioId);
  if (mainSquad.length < 6) {
    return res.status(400).send("No puedes tener menos de 5 criaturas");
  }

  const usuarioDoc = await UsuarioModel.get(usuarioId);
  if (!usuarioDoc) {
    return res.status(404).send("Usuario no encontrado");
  }
  const usuario = usuarioDoc.toJSON() as Usuario;

  try {
    await CriaturaModel.update(
      { id: criatura.id },
      { usuario: "traspaso" },
      { condition: new dynamoose.Condition().where("usuario").eq(usuarioId) } as any
    );
  } catch (_) {
    return res.status(409).send("Ya no eres dueño de esa criatura");
  }

  const precio = Math.max(50, Number(criatura.precio) || 50);

  await TraspasoModel.create({
    criatura: criaturaId,
    vendedor: usuarioId,
    valor: precio,
    precio,
    pujas: "0," + precio + ";",
    pujaMax: 0,
    escrowed: 1,
  });

  const userUpdate: Record<string, any> = {
    oro: (Number(usuario.oro) || 0) + precio,
  };
  if (usuario.alin && typeof usuario.alin === "string" && usuario.alin.indexOf(criaturaId) !== -1) {
    try {
      const parsed = JSON.parse(usuario.alin);
      if (Array.isArray(parsed)) {
        userUpdate.alin = JSON.stringify(parsed.filter((e: any) => e && e.id !== criaturaId));
      } else if (parsed && typeof parsed === "object") {
        delete parsed[criaturaId];
        userUpdate.alin = JSON.stringify(parsed);
      }
    } catch (_) {}
  }

  const response = await UsuarioModel.update({ id: usuarioId }, userUpdate);
  res.send(response);
});

export default router