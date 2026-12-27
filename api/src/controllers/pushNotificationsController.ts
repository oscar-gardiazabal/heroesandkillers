import express from "express";
// import axios from 'axios';
// import webpush from "web-push";

// import User from '@/models/User';
// import PushSubscription, { PushSubscriptionModel } from '@/models/PushSubscription';
// import FirebasePushSubscription from '@/models/FirebasePushSubscription';
// import { findAll } from "@/controllers";

const router = express.Router();

// const testers = [];

router.get("/", async function (req, res) {
  // const pushSubscriptions = await findAll(FirebasePushSubscription, req);
  // res.send(pushSubscriptions);
});

router.post("/", async function (req, res) {
  // // NEVER SEND ERROR FOR THIS
  // try {
  //   const endpoint = "" + req.body.endpoint;
  //   const keys = req.body.keys;

  //   if (!endpoint || !keys) {
  //     res.status(400).send("missing data: !endpoint || !keys");
  //   }

  //   const userId = req.user && Number(req.user.sub);

  //   const token = keys.auth;
  //   const key = keys.p256dh;
  //   if (!token || !key) return;

  //   const data: any = {
  //     public_key: key,
  //     auth_token: token
  //   }
  //   if (userId) {
  //     data.user_id = userId;
  //   }

  //   await PushSubscription.update(data, { where: { endpoint } });
  // } catch (e) {
  //   //
  // }

  // res.send("done");
});

router.post("/cordova", async function (req, res) {
  // const userId = req.user && Number(req.user.sub);
  // const device = req.body.device;
  // const platform = req.body.platform;

  // const update: any = { platform }
  // if (userId) update.user_id = userId;

  // FirebasePushSubscription.upsert({
  //   device
  // }, update);
});

// router.post('/sendWeb', async function (req, res) {

//   if ("1" != req.user.sub) {
//     res.status(403).send("!admin");
//     return;
//   }

//   const test = req.body.test;
//   const title = req.body.title;
//   let body = req.body.body;
//   const userEmail = req.body.user;
//   const url = req.body.url;
//   // const icon = req.body.icon;
//   // const action = req.body.action;

//   if (test) {
//     body += " (test)";
//   }

//   let pushes: PushSubscriptionModel[] = [];

//   if (test) {
//     // WEB
//     pushes = await PushSubscription.findAll({
//       where: {
//         user_id: testers
//       }
//     });

//   } else {
//     // BY USER
//     let usersIds: number[] | null = null;
//     if (userEmail) {
//       const users = await User.findAll({ where: { email: userEmail } });
//       usersIds = users.map((user) => user.id);
//     }

//     // WEB
//     const query: any = { where: {} }
//     if (usersIds) {
//       query.where.user_id = usersIds;
//     }
//     pushes = await PushSubscription.findAll();
//   }

//   const promises: any[] = [];

//   // WEB
//   const VAPID_PUBLIC_KEY = "BMtmr7zSWCghQMvxlzEBqFwGL8ayTWHwGeD_CED76yrCqgyeL5QoQaL8CKJbhwzNUjXUtbFv0dkGxO2fR4RXuDU"
//   const VAPID_PRIVATE_KEY = "LOsR72Mr1WmXKFfi5NEoasQF1ctMsMZ8nyXj1V9Bhi4"
//   webpush.setVapidDetails('mailto:info@comoquiero.cl', VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

//   for (const push of pushes) {
//     const promise = webpush.sendNotification({
//       endpoint: push.endpoint,
//       keys: {
//         p256dh: push.public_key,
//         auth: push.auth_token,
//       }
//     }, JSON.stringify({ title, body, url }))
//       .catch((e) => {
//         console.log(e.body, e.statusCode);
//       })

//     promises.push(promise);
//   }

//   await Promise.all(promises);
//   // console.log("responses", responses.map(response => response && response.data));

//   res.send(pushes.length + " sent");
// });

// router.post('/sendAndroid', async function (req, res) {

//   if ("1" != req.user.sub) {
//     return res.status(403).send("!admin");
//   }

//   const test = req.body.test;
//   const title = req.body.title;
//   let body = req.body.body;
//   const userEmail = req.body.user;
//   const url = req.body.url;
//   // const icon = req.body.icon;
//   // const action = req.body.action;

//   if (test) {
//     body += " (test)";
//   }

//   const API_ACCESS_KEY = process.env.FCM_SERVER_KEY || "";

//   let androids: string[] = [];

//   if (test) {
//     // ANDROID
//     const pushSubscriptionsAndroid = await FirebasePushSubscription.findAll({
//       where: {
//         platform: "android",
//         user_id: testers
//       }
//     });
//     androids = pushSubscriptionsAndroid.map((push) => push.device);

//   } else {
//     // BY USER
//     let usersIds: number[] | null = null;
//     if (userEmail) {
//       const users = await User.findAll({ where: { email: userEmail } });
//       usersIds = users.map((user) => user.id);
//     }

//     // ANDROID
//     let androidsQuery: any = { where: { platform: "android" } };
//     if (usersIds) {
//       androidsQuery.where.user_id = usersIds;
//     }
//     const pushSubscriptionsAndroid = await FirebasePushSubscription.findAll(androidsQuery);
//     androids = pushSubscriptionsAndroid.map((push) => push.device);
//   }

//   if (!androids.length) {
//     return res.status(400).send("!androids.length");
//   }

//   //https://github.com/phonegap/phonegap-plugin-push/blob/master/docs/PAYLOAD.md

//   // ANDROID
//   let success = 0;
//   let failure = 0;
//   for (let i = 0; i < androids.length; i += 1000) {

//     let response;
//     try {
//       response = await axios.post('https://fcm.googleapis.com/fcm/send', {
//         registration_ids: androids.slice(i, i + 999),
//         data: { title, body, url }
//       }, {
//         headers: {
//           Authorization: "key=" + API_ACCESS_KEY
//         }
//       });
//     } catch (e) {
//       return res.status(400).send(e);
//     }

//     try {
//       const data = response.data;
//       success += data.success;
//       failure += data.failure;
//     } catch (e) {
//       //
//     }
//   }

//   res.send(success + " success, " + failure + " failure");
// });

// router.post('/sendIos', async function (req, res) {

//   if ("1" != req.user.sub) {
//     return res.status(403).send("!admin");
//   }

//   const test = req.body.test;
//   const title = req.body.title;
//   let body = req.body.body;
//   const userEmail = req.body.user;
//   const url = req.body.url;
//   // const icon = req.body.icon;
//   // const action = req.body.action;

//   if (test) {
//     body += " (test)";
//   }

//   const API_ACCESS_KEY = process.env.FCM_SERVER_KEY || "";

//   let pushSubscriptionsIOS: any[] = [];
//   let ios: string[] = [];

//   if (test) {
//     // IOS
//     pushSubscriptionsIOS = await FirebasePushSubscription.findAll({
//       where: {
//         platform: "ios",
//         user_id: testers
//       }
//     });
//     ios = pushSubscriptionsIOS.map((push) => push.device);

//   } else {
//     // BY USER
//     let usersIds: number[] | null = null;
//     if (userEmail) {
//       const users = await User.findAll({ where: { email: userEmail } });
//       usersIds = users.map((user) => user.id);
//     }

//     // IOS
//     let iosQuery: any = { where: { platform: "ios" } };
//     if (usersIds) {
//       iosQuery.where.user_id = usersIds;
//     }
//     pushSubscriptionsIOS = await FirebasePushSubscription.findAll(iosQuery);
//     ios = pushSubscriptionsIOS.map((push) => push.device);
//   }

//   if (!ios.length) {
//     return res.status(400).send("!ios.length");
//   }

//   //https://github.com/phonegap/phonegap-plugin-push/blob/master/docs/PAYLOAD.md

//   let success = 0;
//   let failure = 0;
//   for (let i = 0; i < ios.length; i += 1000) {

//     let response;
//     try {
//       response = await axios.post('https://fcm.googleapis.com/fcm/send', {
//         registration_ids: ios.slice(i, i + 999),
//         data: { title, body, url },
//         // notification: { title, body, url },
//         notification: { title, body },
//         // priority: "high"
//       }, {
//         headers: {
//           Authorization: "key=" + API_ACCESS_KEY
//         }
//       });
//     } catch (e) {
//       return res.status(400).send(e);
//     }

//     try {
//       const data = response.data;
//       success += data.success;
//       failure += data.failure;
//     } catch (e) {
//       //
//     }
//   }

//   res.send(success + " success, " + failure + " failure");
// });

export default router;