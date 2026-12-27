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
  credentialsRequired: false
});

// router.use('/:controller', jwtMiddleware, async function (req, res, next) {
//   return requestApi(req, res, next);
// }, async function (err, req, res, next) {
//   // IGNORE jwt ERRORS
//   return requestApi(req, res, next);
// })
router.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept, Authorization, cache-control");
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  next();
});

router.use('/:controller', jwtMiddleware, async function (req, res, next) {
  return requestApi(req, res, next);
});

async function requestApi(req, res, next) {
  const paramController = req.params.controller;
  if (paramController.includes(".")) {
    return res.status(404).end();
  }

  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "*");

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

// router.get('/', function (req, res, next) {
//   return res.send("express api")
// });

export default router;