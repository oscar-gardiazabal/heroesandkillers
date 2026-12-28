import { getGoogleClientSecret } from '@/libs/config';
import passport from 'passport';
import passportGoogle from 'passport-google-oauth20';
import { v4 } from "uuid";

import UserModel, { User } from '@/models/user';
import { ensureUsuarioId } from '@/services/usuario';

passport.use(new passportGoogle.Strategy({
  clientID: "632844701353-dnku1odl4rm33lvr6p5i6n06oostb0pf.apps.googleusercontent.com",
  clientSecret: getGoogleClientSecret(),
  callbackURL: "/auth/google/callback",
  proxy: true,
  passReqToCallback: true
},
  async function (_req, _accessToken, _refreshToken, profile, done) {
    try {
      const profileId = profile.id;
      const profileData = {
        issuer: "google",
        issuer_id: profileId,
      };

      let docUser: any = profileId ? await UserModel.get(profileId) : undefined;
      if (docUser && (!docUser.issuer || !docUser.issuer_id)) {
        docUser = await UserModel.update({ id: docUser.id }, profileData);
      }

      if (!docUser && profileId) {
        const byIssuer = await UserModel.query({ issuer_id: profileId }).all().exec();
        docUser = (byIssuer || []).find((u: any) => u && (!u.issuer || u.issuer === "google"));
      }

      if (!docUser) {
        docUser = await UserModel.create({
          id: profileId || v4(),
          ...profileData
        });
      }

      const user = docUser.toJSON() as User;
      await ensureUsuarioId(user, profile.displayName);
      done(null, user);
    } catch (err) {
      done(err as any);
    }
  }
));

export default passport;