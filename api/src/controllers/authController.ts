import { getJwtSecret } from '@/libs/config';
import express from 'express';
import jwt from 'jsonwebtoken';
import passport from '@/libs/passport';
import { verifyAppleIdentityToken } from '@/libs/appleAuth';
import UserModel, { User } from '@/models/user';
import { ensureUsuarioId } from '@/services/usuario';

const APP_URL = process.env.APP_URL || "https://heroesandkillers.com";
const APP_AUTH_CALLBACK = "com.heroesandkillers.app://logged";

const router = express.Router();
const secret = getJwtSecret();

const ALLOWED_ORIGINS = [
  "http://hak.abc",
  "http://hak.localhost",
  "https://heroesandkillers.pages.dev",
  "https://heroesandkillers.com",
];

function resolveRedirectBase(raw?: string): string {
  if (raw === "app" || raw === APP_AUTH_CALLBACK) {
    return APP_AUTH_CALLBACK;
  }
  if (raw && (ALLOWED_ORIGINS.indexOf(raw) !== -1 || /^https:\/\/[a-z0-9-]+\.heroesandkillers\.pages\.dev$/.test(raw))) {
    return raw + "/logged";
  }
  return APP_URL + "/logged";
}

router.get('/google', (req, res, next) => {
  const isNative = req.query.platform === "app";
  const state = isNative
    ? "app"
    : typeof req.query.origin === "string"
      ? req.query.origin
      : APP_URL;
  passport.authenticate('google', { session: false, scope: ['profile'], state })(req, res, next);
});

// https://stackoverflow.com/questions/42508640/facebook-passport-with-jwt
router.get('/google/callback',
  passport.authenticate('google', { session: false }), (req, res) => {
    let user = (req as any).user;
    // user = user.toObject ? user.toObject() : user;
    console.log("/google/callback", user)

    const redirectBase = resolveRedirectBase(typeof req.query.state === "string" ? req.query.state : undefined);
    const token = jwt.sign(user, secret);
    res.redirect(redirectBase + "?access_token=" + token);
  }
);

router.post('/apple', async (req, res) => {
  const body = req.body || {};
  const identityToken = typeof body.identityToken === "string" ? body.identityToken : "";
  if (!identityToken) {
    return res.status(400).end("Missing identityToken");
  }

  let verified;
  try {
    verified = await verifyAppleIdentityToken(identityToken);
  } catch (err) {
    const msg = err && (err as any).message ? (err as any).message : err;
    console.error("/apple verify error", msg);
    return res.status(401).end("Invalid Apple identity token");
  }

  const profileData = {
    issuer: "apple",
    issuer_id: verified.sub,
  };

  let docUser;
  const existing = await UserModel.scan(profileData).exec();
  if (existing && existing.length) {
    docUser = existing[0];
  } else {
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

  const token = jwt.sign(user, secret);
  res.json({ access_token: token, user });
});

export default router;