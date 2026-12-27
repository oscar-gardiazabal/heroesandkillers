import { getGoogleClientSecret, getJwtSecret } from '@/libs/config';
import express from 'express';
import passport from 'passport';
import passportGoogle from 'passport-google-oauth20';
import passportJWT from 'passport-jwt';
import { v4 } from "uuid";

import UserModel, { User } from '@/models/user';
import { ensureUsuarioId } from '@/services/usuario';

const router = express.Router();

passport.use(new passportGoogle.Strategy({
  clientID: "632844701353-dnku1odl4rm33lvr6p5i6n06oostb0pf.apps.googleusercontent.com",
  clientSecret: getGoogleClientSecret(),
  callbackURL: "/auth/google/callback",
  proxy: true,
  passReqToCallback: true
},
  async function (req, accessToken, refreshToken, profile, done) {
    // console.log("google profile", profile);

    const profileId = profile.id;
    // const profileProvider = profile.provider; //'google'
    // const profileLocale = profile.locale; //'en'

    const profileData = {
      issuer: "google",
      issuer_id: profileId,
    }

    let docUser;

    // BY ISSUER
    let issuerFinds = await UserModel.scan(profileData).exec();
    if (issuerFinds && issuerFinds.length) {
      docUser = issuerFinds[0];
    }

    // RECOVER ISSUER ID
    if (!docUser) {
      let issuerFinds: User[] = await UserModel.query({ id: profileId }).exec() as any;
      if (issuerFinds && issuerFinds.length) {
        docUser = await UserModel.update({ id: issuerFinds[0].id }, profileData);
      }
    }

    // NEW
    if (!docUser) {
      docUser = await UserModel.create({
        id: profileId || v4(),
        ...profileData
      });
    }

    const user = docUser.toJSON() as User;
    await ensureUsuarioId(user, profile.displayName);
    console.log("passport user", user);
    done(null, user);
  }
));

passport.use(new passportJWT.Strategy({
  jwtFromRequest: passportJWT.ExtractJwt.fromAuthHeaderWithScheme("jwt"),
  secretOrKey: getJwtSecret()
}, function (jwt_payload, done) {
  console.log("jwt_payload", jwt_payload.data);
  return done(null, jwt_payload.data)
}));

router.use(passport.initialize());

export default passport;