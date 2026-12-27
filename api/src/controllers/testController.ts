import express from 'express';

const router = express.Router();

router.get("/ip", async function (req, res) {
  const ctx = (req as any).apiGateway || req;
  const ip = ctx.ip;
  return res.send(ip);
});

router.get("/userAgent", async function (req, res) {
  const ctx = (req as any).apiGateway || req;
  const userAgent = ctx.headers['user-agent'];
  return res.send(userAgent);
});

export default router