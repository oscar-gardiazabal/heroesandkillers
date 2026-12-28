import '@/libs/config';
import express from 'express';
import 'express-async-errors';
// import cors from 'cors';
import bodyParser from 'body-parser';
import AWS from 'aws-sdk';

import routes from '@/routes';

process.env.FONTCONFIG_PATH='/var/task/fonts'

const awsConfig: any = {
  region: process.env.AWS_REGION || "us-east-1"
};
if (process.env.HAK_AWS_ACCESS_KEY_ID && process.env.HAK_AWS_SECRET_ACCESS_KEY) {
  awsConfig.accessKeyId = process.env.HAK_AWS_ACCESS_KEY_ID;
  awsConfig.secretAccessKey = process.env.HAK_AWS_SECRET_ACCESS_KEY;
}
AWS.config.update(awsConfig);

const app = express();
app.set("trust proxy", true);

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Methods", "GET,POST,PUT,PATCH,DELETE,OPTIONS");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept, Authorization, cache-control, Pragma, Expires, If-None-Match"
  );
  res.header("Access-Control-Expose-Headers", "Authorization");
  if (req.method === "OPTIONS") {
    return res.status(200).end();
  }
  next();
});

app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

app.use(routes);

app.use((err: any, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  void next;
  const status = Number(err && (err.status || err.statusCode)) || 500;
  if (status >= 500) {
    console.error("Unhandled API error:", err && err.message ? err.message : err);
  }
  if (res.headersSent) {
    return;
  }
  const message =
    status < 500 && err && typeof err.message === "string"
      ? err.message
      : "Internal server error";
  res.status(status).json({ error: message });
});

export default app;