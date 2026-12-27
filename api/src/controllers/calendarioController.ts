import express from 'express';
import { getCalendarioDivision } from "@/services/calendario";

const router = express.Router();

router.get("/:division", async function (req, res) {
  const division = Number(req.params.division);
  if (!division) return res.status(400).end("!division");
  const calendario = await getCalendarioDivision(division);
  res.send(calendario);
});

export default router