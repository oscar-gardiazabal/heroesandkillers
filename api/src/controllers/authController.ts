import crypto from 'crypto';
import { getJwtSecret } from '@/libs/config';
import express from 'express';
import jwt from 'jsonwebtoken';
import passport from '@/libs/passport';
import { verifyAppleIdentityToken } from '@/libs/appleAuth';
import UserModel, { User } from '@/models/user';
import { ensureUsuarioId } from '@/services/usuario';

const APP_URL = process.env.APP_URL || "https://heroesandkillers.com";
const APP_AUTH_CALLBACK = "com.heroesandkillers.app://logged";
const OAUTH_STATE_TTL_MS = 15 * 60 * 1000;

const router = express.Router();
const secret = getJwtSecret();

const ALLOWED_ORIGINS = [
  "http://hak.abc",
  "http://hak.localhost",
  "http://localhost:3000",
  "https://heroesandkillers.pages.dev",
  "https://heroesandkillers.com",
  "https://www.heroesandkillers.com",
];

const NATIVE_ORIGINS = [
  "app",
  APP_AUTH_CALLBACK,
  "capacitor://localhost",
  "com.heroesandkillers.app://localhost",
  "http://localhost",
  "https://localhost",
];

function toBase64Url(buf: Buffer): string {
  return buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function fromBase64Url(input: string): Buffer {
  let b64 = input.replace(/-/g, "+").replace(/_/g, "/");
  while (b64.length % 4 !== 0) {
    b64 += "=";
  }
  return Buffer.from(b64, "base64");
}

function signOAuthState(target: string): string {
  const payload = toBase64Url(
    Buffer.from(
      JSON.stringify({
        t: target,
        ts: Date.now(),
        n: crypto.randomBytes(8).toString("hex"),
      }),
      "utf8"
    )
  );
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex").slice(0, 32);
  return `${payload}.${sig}`;
}

function verifyOAuthState(rawState?: string): string | undefined {
  if (!rawState || typeof rawState !== "string") return undefined;
  const dot = rawState.indexOf(".");
  if (dot <= 0) return undefined;
  const payload = rawState.slice(0, dot);
  const sig = rawState.slice(dot + 1);
  const expectedSig = crypto.createHmac("sha256", secret).update(payload).digest("hex").slice(0, 32);
  if (sig.length !== expectedSig.length) return undefined;
  if (!crypto.timingSafeEqual(Buffer.from(sig, "utf8"), Buffer.from(expectedSig, "utf8"))) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(fromBase64Url(payload).toString("utf8"));
    if (!parsed || typeof parsed.t !== "string" || typeof parsed.ts !== "number") {
      return undefined;
    }
    if (Math.abs(Date.now() - parsed.ts) > OAUTH_STATE_TTL_MS) {
      return undefined;
    }
    return parsed.t;
  } catch (_) {
    return undefined;
  }
}

function signUserToken(user: User): string {
  return jwt.sign(
    { id: user.id, issuer: user.issuer },
    secret,
    { expiresIn: "30d", algorithm: "HS256" }
  );
}

function resolveRedirectBase(raw?: string): string {
  if (raw && NATIVE_ORIGINS.indexOf(raw) !== -1) {
    return APP_AUTH_CALLBACK;
  }
  if (raw && (ALLOWED_ORIGINS.indexOf(raw) !== -1 || /^https:\/\/[a-z0-9-]+\.heroesandkillers\.pages\.dev$/.test(raw))) {
    return raw + "/logged";
  }
  return APP_URL + "/logged";
}

router.get('/google', (req, res, next) => {
  const isNative = req.query.platform === "app";
  const rawOrigin = typeof req.query.origin === "string" ? req.query.origin : APP_URL;
  const target = isNative || NATIVE_ORIGINS.indexOf(rawOrigin) !== -1 ? "app" : rawOrigin;
  const state = signOAuthState(target);
  passport.authenticate('google', { session: false, scope: ['profile'], state })(req, res, next);
});

router.get(
  '/google/callback',
  (req, res, next) => {
    const verifiedTarget = verifyOAuthState(typeof req.query.state === "string" ? req.query.state : undefined);
    if (!verifiedTarget) {
      return res.status(400).send("Invalid or expired OAuth state");
    }
    (req as any)._oauthTarget = verifiedTarget;
    next();
  },
  passport.authenticate('google', { session: false }),
  (req, res) => {
    const user = (req as any).user as User;
    const redirectBase = resolveRedirectBase((req as any)._oauthTarget);
    const token = signUserToken(user);
    res.redirect(redirectBase + "?access_token=" + encodeURIComponent(token));
  }
);

router.post('/apple', async (req, res) => {
  const body = req.body || {};
  const identityToken = typeof body.identityToken === "string" ? body.identityToken : "";
  const expectedNonce = typeof body.nonce === "string" && body.nonce ? body.nonce : undefined;
  if (!identityToken) {
    return res.status(400).end("Missing identityToken");
  }

  let verified;
  try {
    verified = await verifyAppleIdentityToken(identityToken, expectedNonce);
  } catch (err) {
    const msg = err && (err as any).message ? (err as any).message : err;
    console.error("/apple verify error", msg);
    return res.status(401).end("Invalid Apple identity token");
  }

  const profileData = {
    issuer: "apple",
    issuer_id: verified.sub,
  };

  let docUser: any = await UserModel.get("apple_" + verified.sub);
  if (!docUser) {
    const byIssuer = await UserModel.query({ issuer_id: verified.sub }).all().exec();
    docUser = (byIssuer || []).find((u: any) => u && u.issuer === "apple");
  }
  if (!docUser) {
    docUser = await UserModel.create({
      id: "apple_" + verified.sub,
      ...profileData,
    });
  }

  const givenName = typeof body.givenName === "string" ? body.givenName.trim() : "";
  const familyName = typeof body.familyName === "string" ? body.familyName.trim() : "";
  const displayName = [givenName, familyName].filter(Boolean).join(" ").trim() || undefined;

  const user = docUser.toJSON() as User;
  await ensureUsuarioId(user, displayName);

  const token = signUserToken(user);
  res.json({ access_token: token, user });
});

export default router;