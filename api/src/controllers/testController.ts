import express from 'express';

const router = express.Router();

router.get("/ip", async function (req, res) {
  const forwarded = req.headers && req.headers["x-forwarded-for"];
  const forwardedIp = Array.isArray(forwarded)
    ? forwarded[0]
    : typeof forwarded === "string"
      ? forwarded.split(",")[0].trim()
      : "";
  const ip = req.ip || forwardedIp || "";
  return res.send(ip);
});

router.get("/userAgent", async function (req, res) {
  const userAgent = (req.headers && req.headers["user-agent"]) || "";
  return res.send(userAgent);
});

export default router