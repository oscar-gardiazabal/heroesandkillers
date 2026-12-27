// https://github.com/tonyfromundefined/nuxt-serverless

const express = require('express');
const asyncify = require('express-asyncify');
const { Nuxt } = require('nuxt');

const nuxtConfig = require('./nuxt.config');

const IS_PROD = process.env.NODE_ENV === 'production';

const nuxt = new Nuxt({
  ...nuxtConfig,
  dev: !IS_PROD,
});

let isNuxtReady = false;

const app = asyncify(express());

// // https://stackoverflow.com/questions/37194630/how-to-generate-a-sitemap-in-expressjs
// app.get('/sitemap-:prefix.txt', async function (req, res) {
//   const sitemap = await getSitemap(req.params.prefix);
//   return res.set('Content-Type', 'text/plain').send(sitemap);
// });

app.use('/', express.static('./src/static'));

app.use(async (req, res) => (isNuxtReady || await nuxt.ready() && (isNuxtReady = true)) && nuxt.render(req, res));

module.exports = {
  app,
  nuxt,
};