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

// app.use(bodyParser.urlencoded({ extended: false }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());

// app.use(cors({
//   // allowedHeaders: "*"
//   allowedHeaders: "Content-Type,Authorization,cache-control" //IE11:
// }));

// // CORS
// // http://johnzhang.io/options-request-in-express
// app.use(function (req, res, next) {
//   if ('OPTIONS' === req.method) return res.send(200);
//   next();
// });

// // https://stackoverflow.com/questions/20429592/no-cache-in-node-js-server
// app.use(function (req, res, next) {
//   res.header('cache-control', 'private, no-cache, no-store, must-revalidate');
//   res.header('Expires', '-1');
//   res.header('Pragma', 'no-cache');
//   next();
// });

app.use(routes);

export default app;