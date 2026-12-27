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

  // FIX
  if (equipo && !equipo.length) {
    const promises: any[] = [];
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

  let equipo = await getCriaturasUsuario(usuarioId);

  // FIX
  if (equipo && !equipo.length) {
    const promises: any[] = [];
    for (let j = 0; j < 10; j++) {
      promises.push(crearCriatura(usuarioId));
    }
    await Promise.all(promises);

    equipo = await getCriaturasUsuario(usuarioId);
  }

  for (const criatura of equipo) {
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
  }

  res.send(equipo);
});

router.get("/academia/usuario", async function (req, res) {
  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const criaturas = await getAcademiaUsuario(usuarioId);
  res.send(criaturas);
});

router.post("/vender/:criaturaId", async function (req, res) {
  console.log("vender")

  const user = req.user;
  if (!user) return res.status(401).end("!user");

  const usuarioId = await ensureUsuarioId(user);
  const criaturas = await CriaturaModel.query({ usuario: usuarioId }).exec();
  if (criaturas.length < 6) throw "No puedes tener menos de 5 criaturas!";

  const criaturaId = req.params.criaturaId;
  const criatura: Criatura = await CriaturaModel.get(criaturaId) as any;
  if (criatura.usuario != usuarioId) throw "Ya no eres dueño de esa criatura"

  const usuario: Usuario = await UsuarioModel.get(usuarioId) as any;
  if (!usuario) throw "!usuario";

  const date = new Date();
  date.setDate(date.getDate() + 3);

  const precio = criatura.precio || 50

  console.log("traspaso create", criaturaId)
  await TraspasoModel.create({
    criatura: criaturaId,
    vendedor: usuarioId,
    valor: precio,
    precio: precio || 50,
    pujas: "0," + precio + ";",
    pujaMax: 0
  });

  console.log("criatura update", criatura.id)
  await CriaturaModel.update({ id: criatura.id }, { $REMOVE: ["usuario"] });

  console.log("usuario update", usuarioId)
  const response = await UsuarioModel.update({ id: usuarioId }, {
    oro: (usuario.oro || 0) + precio
  });

  res.send(response);
});

export default router