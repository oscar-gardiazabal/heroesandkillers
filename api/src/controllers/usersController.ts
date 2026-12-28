import express from 'express';

import { scan } from '@/controllers';
import User from "@/models/user";

const ADMIN_USER_ID = "112113313111247916905";
const router = express.Router();

router.get('/', async function (req, res) {
  if (!req.user || !req.user.id) {
    return res.status(401).end("!user");
  }
  if (req.user.id !== ADMIN_USER_ID) {
    return res.status(403).end("!admin");
  }
  const users = await scan(User, req);
  res.send(users);
});

router.get('/me', async function (req, res) {
  const user = req.user;
  if (!user || !user.id) {
    return res.status(401).end("!user");
  }

  const doc = await User.get(user.id);
  if (!doc) {
    return res.status(401).end("!user");
  }

  const safeUser = doc.toJSON() as any;
  delete safeUser.email_token;
  res.send(safeUser);
});

router.get('/:userId', async function (req, res) {
  if (!req.user || !req.user.id) {
    return res.status(401).end("!user");
  }
  const userId = req.params.userId;
  if (req.user.id !== userId && req.user.id !== ADMIN_USER_ID) {
    return res.status(403).end("!forbidden");
  }
  const doc = await User.get(userId);
  if (!doc) {
    return res.status(404).end("!found");
  }
  const safeUser = doc.toJSON() as any;
  delete safeUser.email_token;
  res.send(safeUser);
});

export default router;