import express from 'express';

import trofeoModel from "@/models/trofeo";

const router = express.Router();

router.get("/usuario/:usuarioId", async function (req, res) {
  const usuario = req.params.usuarioId;
  const trofeos = await trofeoModel.query({ usuario }).all().exec();
  res.send(trofeos || []);
});

export default router