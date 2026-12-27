// https://github.com/awslabs/aws-serverless-express/blob/b745086f48082128611882dfe46b336bcc917968/examples/basic-starter/lambda.js

const awsServerlessExpress = require('aws-serverless-express');
const { app } = require('./app');

const binaryMimeTypes = [
  'application/javascript',
  'application/json',
  'application/octet-stream',
  'application/xml',
  'font/eot',
  'font/opentype',
  'font/otf',
  'image/jpeg',
  'image/png',
  'image/jpg',
  'image/svg+xml',
  'image/x-icon',
  'image/webp',
  'webp',
  'text/comma-separated-values',
  'text/css',
  'text/html',
  'text/javascript',
  'text/plain',
  'text/text',
  'text/xml'
];

const server = awsServerlessExpress.createServer(app, null, binaryMimeTypes);

exports.handler = (event, context) => awsServerlessExpress.proxy(server, event, context);