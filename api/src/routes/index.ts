import { getJwtSecret } from '@/libs/config';
import express from "express"
import jwt from 'express-jwt';

import { User } from "@/models/user";

const router = express.Router();

// https://github.com/auth0/express-jwt/issues/215
declare global {
  namespace Express {
    interface Request {
      user: User
    }
  }
}

export const jwtMiddleware = jwt({
  secret: getJwtSecret(),
  algorithms: ["HS256"],
  credentialsRequired: false
} as any);

function jwtErrorRecovery(err: any, req: express.Request, _res: express.Response, next: express.NextFunction) {
  if (err && err.name === "UnauthorizedError") {
    delete (req as any).user;
    return next();
  }
  return next(err);
}

router.use('/:controller', jwtMiddleware, jwtErrorRecovery, async function (req, res, next) {
  return requestApi(req, res, next);
});

async function requestApi(req, res, next) {
  const paramController = req.params.controller;
  if (!paramController || !/^[a-zA-Z0-9]+$/.test(paramController)) {
    return res.status(404).end();
  }

  let controller;
  try {
    controller = await import("../controllers/" + paramController + "Controller");
  } catch (err) {
    if (err && err.code === "MODULE_NOT_FOUND") {
      return res.status(404).end();
    }
    throw err;
  }
  return controller.default(req, res, next);
}

export default router;