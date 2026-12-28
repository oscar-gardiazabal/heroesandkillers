const isDev = "development" == process.env.NODE_ENV;
const isProduction = "production" == process.env.NODE_ENV;
const isHotfix = "hotfix" == process.env.NODE_ENV;
const isBeta = "test" == process.env.NODE_ENV;

const now = new Date();
const VERSION = ("" + now.getUTCFullYear()).slice(-2)
  + "." + (now.getUTCMonth() + 1)
  + "." + now.getUTCDate()
  + "." + now.getUTCHours()
  + "." + now.getUTCMinutes();

let APP_URL = process.env.APP_URL || 'https://heroesandkillers.pages.dev';
let API_URL = process.env.API_URL || 'https://hmpfdhzx52.execute-api.us-east-1.amazonaws.com';

console.log("nuxt.config.js APP_URL", APP_URL);
console.log("nuxt.config.js API_URL", API_URL);
console.log("nuxt.config.js NODE_ENV", process.env.NODE_ENV);
console.log("nuxt.config.js isDev", isDev);
console.log("nuxt.config.js isProduction", isProduction);
console.log("nuxt.config.js isHotfix", isHotfix);

const config = {
  buildDir: process.env.NUXT_BUILD_DIR || '.nuxt',
  ssr: false,
  plugins: [
    "plugins/router",
    { src: "plugins/native", ssr: false },
    { src: "plugins/index", ssr: false },
    { src: 'plugins/swal', ssr: false },
    { src: "plugins/please-wait", ssr: false },
  ],
  modules: [
    "@nuxtjs/device",
    "nuxt-polyfill"
  ],
  buildModules: [
    '@nuxtjs/localforage',
    "@nuxt/typescript-build",
    // '@nuxtjs/eslint-config-typescript',
    // https://github.com/logaretm/nuxt-serverless-demo/blob/master/nuxt.config.js
    "@nuxtjs/pwa",
    "@nuxtjs/vuetify",
    '@nuxtjs/google-analytics'
  ],
  vuetify: {
    defaultAssets: false,
    icons: {
      iconfont: "mdi"
    },
    theme: {
      themes: {
        light: {
          primary: "#ddac22",
          // secondary: "#",
          // secondary: "#",
          // accent: "#",
          // favorite: "#"
        },
        dark: false
      },
    },
    treeShake: isProduction || isHotfix || isBeta
  },
  googleAnalytics: { id: 'UA-55973471-8' },
  build: {
    analyze: false,
    hardSource: false,
    extend(config, ctx) {
      // https://morioh.com/p/35415109d1c3
      config.resolve.alias["vue"] = "vue/dist/vue.common";

      config.stats = "minimal";
      config.devtool = '#source-map'; //SAVE TIME ON BUILD BUSGANG UPLOADS

      // https://github.com/nuxt-community/dotenv-module/issues/11
      config.node = {
        fs: "empty"
      };
    },
    // https://stackoverflow.com/questions/56350912/nuxt-application-taking-more-than-4-minutes-to-compile
    loaders: {
      vue: {
        prettify: false
      },
      scss: {
        implementation: require('sass'),
        sassOptions: {
          fiber: false
        }
      },
      sass: {
        implementation: require('sass'),
        sassOptions: {
          fiber: false
        }
      },
      // https://github.com/nuxt/nuxt.js/issues/7328
      imgUrl: { esModule: false }
    },
    extractCSS: {
      ignoreOrder: false
    }
  },
  typescript: {
    typeCheck: false
    // ignoreNotFoundWarnings: true
  },
  head: {
    meta: [
      // https://github.com/nuxt/nuxt.js/issues/168
      {
        hid: "viewport",
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, minimal-ui, minimum-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
      }
    ],
    link: [
      {
        rel: "preconnect",
        href: "https://s3.amazonaws.com",
        crossorigin: true
      },
    ],
    script: [
      { src: '/images.js' },
      // { src: 'https://code.createjs.com/easeljs-0.6.1.min.js' },
      { src: 'https://code.createjs.com/easeljs-0.7.1.min.js' },
      { src: '/Filter.js' },
      { src: '/ColorFilter.js' },
      { src: '/FilteredSprite.js' },
      { src: '/easeljs_Touch.js' }
    ]
  },
  css: [
    // <link rel="shortcut icon" href="../../hak_static/img/iHak.ico">
    // <link rel="stylesheet" href="../../hak_static/styles/adapt/master.css" />
    // <link rel="stylesheet" href="../../hak_static/js/jquery-ui-1.10.2/themes/base/jquery-ui.css" />
    // <link rel="stylesheet" type="text/css" href="../../hak_static/styles/plugins/visualize.css" />
    // <!--<link rel='stylesheet' href='../../hak_static/styles/index.css'>-->
    // <link rel='stylesheet' href='../../hak_static/styles/index_mob.css'>
    // <link rel='stylesheet' href='../../hak_static/styles/mobile.css'>
    // <link rel='stylesheet' href='../../hak_static/styles/hak.css'>
    // <link rel='stylesheet' href='../../hak_static/styles/common.css'>
    //
    "@mdi/font/css/materialdesignicons.css",
    "@/assets/styles/plugins/visualize.css",
    "@/assets/styles/index_mob.css",
    "@/assets/styles/common.css",
    "@/assets/styles/theme.css"
  ],
  env: { VERSION, APP_URL, API_URL },
  store: false,
  pwa: {
    icon: {
      purpose: ["any", "maskable"]
    },
    meta: {
      name: "Heroes & Killers",
      theme_color: "#1a130c",
      mobileAppIOS: true,
      appleStatusBarStyle: "black-translucent"
    },
    manifest: {
      short_name: "Heroes & Killers",
      name: "Heroes & Killers",
      description: "Estrategia táctica por escuadrones y ligas multijugador.",
      start_url: "/",
      scope: "/",
      id: "/",
      background_color: "#15100b",
      theme_color: "#1a130c",
      display: "standalone",
      orientation: "any",
      prefer_related_applications: false
    }
  },
  workbox: {
    enabled: isProduction && process.env.CAPACITOR_BUILD !== "true",
    cachingExtensions: "sw-custom.js"
  },
  telemetry: false,
  // TEST ALWAYS IMPORT WITH USER CLIENT
  // https://github.com/Timkor/nuxt-polyfill
  polyfill: {
    features: [
      {
        require: 'intersection-observer',
        detect: () => 'IntersectionObserver' in window,
      },
      {
        require: 'request-animation-frame-polyfill',
        detect: () => 'requestAnimationFrame' in window,
      }
    ]
  },
  srcDir: './src',
};

module.exports = config;