import express from 'express';

import { jwtMiddleware } from "@/routes";
import { scan } from '@/controllers';
import User from "@/models/user";

const router = express.Router();

router.get('/', async function (req, res) {
  const users = await scan(User, req);
  res.send(users);
});

router.get('/me', async function (req, res) {
  const user = req.user;

  if (!user) {
    jwtMiddleware(req, res, err => {
      console.log({ err, user: req.user })
      const send = err || req.user;
      return res.status(401).send(send);
    });
    return;
  };

  res.send(user);
});

router.get('/:userId', async function (req, res) {
  const userId = req.params.userId;
  const user = await User.get(userId);
  res.send(user);
});

export default router;