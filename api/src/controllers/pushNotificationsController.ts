import express from "express";

const router = express.Router();

router.get("/", async function (_req, res) {
  return res.json([]);
});

router.post("/", async function (_req, res) {
  return res.json({ ok: true });
});

router.post("/cordova", async function (_req, res) {
  return res.json({ ok: true });
});

export default router;