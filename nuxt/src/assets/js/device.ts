import _window from '@/libraries/window';

let IS_CRAWLER: boolean;
export function isCrawler() {
  return IS_CRAWLER ? IS_CRAWLER : IS_CRAWLER = isCrawlerAgent();
}

export function isMobile(): boolean {
  // USER AGENT
  const navigator = _window.navigator;
  const userAgent = navigator && navigator.userAgent || "";

  const location = _window.location;
  if (location && location.search.indexOf("mobile=") > 0) {
    return true;
  }

  const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
  // console.log("isMobile agent", isMobile, agent);
  return isMobile;
}

export function getPlatform(): "ios" | "android" | "" {
  // USER AGENT
  const device = getDevice();

  if (-1 != ["iPhone", "iPad", "iPod"].indexOf(device)) {
    return "ios";
  }
  if ("Android" == device) {
    return "android";
  }
  return "";
}

export function getDevice(): string {

  // USER AGENT
  const userAgent = "undefined" != typeof navigator ? navigator.userAgent : "";

  if (/iPhone/i.test(userAgent)) {
    return "iPhone";
  }
  if (/iPad/i.test(userAgent)) {
    return "iPad";
  }
  if (/iPod/i.test(userAgent)) {
    return "iPod";
  }

  if (/Android/i.test(userAgent)) {
    return "Android";
  }

  return "";
}

export function getDeviceData(): string {
  return "undefined" != typeof navigator ? navigator.userAgent : "" || "";
}

// http://jsfiddle.net/jlubean/dL5cLjxt/
export function isApple(): boolean {
  const navigator = _window.navigator;
  if (!navigator) return false;
  const isSafari = !!navigator.userAgent.match(/Version\/[\d\.]+.*Safari/);
  const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  return isSafari || iOS;
}

export function appGallery(): boolean {
  const navigator = _window.navigator;
  if (!navigator) return false;
  return navigator.userAgent.toLowerCase().includes("appgallery")
}

////////////////////////////////////////////////////////////////////////////////

function isCrawlerAgent(): boolean {
  const navigator = _window.navigator;
  const userAgent = navigator && navigator.userAgent;

  const botPattern = "(Prerender|googlebot\/|Googlebot-Mobile|Googlebot-Image|Google favicon|Mediapartners-Google|bingbot|slurp|java|wget|curl|Commons-HttpClient|Python-urllib|libwww|httpunit|nutch|phpcrawl|msnbot|jyxobot|FAST-WebCrawler|FAST Enterprise Crawler|biglotron|teoma|convera|seekbot|gigablast|exabot|ngbot|ia_archiver|GingerCrawler|webmon |httrack|webcrawler|grub.org|UsineNouvelleCrawler|antibot|netresearchserver|speedy|fluffy|bibnum.bnf|findlink|msrbot|panscient|yacybot|AISearchBot|IOI|ips-agent|tagoobot|MJ12bot|dotbot|woriobot|yanga|buzzbot|mlbot|yandexbot|purebot|Linguee Bot|Voyager|CyberPatrol|voilabot|baiduspider|citeseerxbot|spbot|twengabot|postrank|turnitinbot|scribdbot|page2rss|sitebot|linkdex|Adidxbot|blekkobot|ezooms|dotbot|Mail.RU_Bot|discobot|heritrix|findthatfile|europarchive.org|NerdByNature.Bot|sistrix crawler|ahrefsbot|Aboundex|domaincrawler|wbsearchbot|summify|ccbot|edisterbot|seznambot|ec2linkfinder|gslfbot|aihitbot|intelium_bot|facebookexternalhit|yeti|RetrevoPageAnalyzer|lb-spider|sogou|lssbot|careerbot|wotbox|wocbot|ichiro|DuckDuckBot|lssrocketcrawler|drupact|webcompanycrawler|acoonbot|openindexspider|gnam gnam spider|web-archive-net.com.bot|backlinkcrawler|coccoc|integromedb|content crawler spider|toplistbot|seokicks-robot|it2media-domain-crawler|ip-web-crawler.com|siteexplorer.info|elisabot|proximic|changedetection|blexbot|arabot|WeSEE:Search|niki-bot|CrystalSemanticsBot|rogerbot|360Spider|psbot|InterfaxScanBot|Lipperhey SEO Service|CC Metadata Scaper|g00g1e.net|GrapeshotCrawler|urlappendbot|brainobot|fr-crawler|binlar|SimpleCrawler|Livelapbot|Twitterbot|cXensebot|smtbot|bnf.fr_bot|A6-Indexer|ADmantX|Facebot|Twitterbot|OrangeBot|memorybot|AdvBot|MegaIndex|SemanticScholarBot|ltx71|nerdybot|xovibot|BUbiNG|Qwantify|archive.org_bot|Applebot|TweetmemeBot|crawler4j|findxbot|SemrushBot|yoozBot|lipperhey|y!j-asr|Domain Re-Animator Bot|AddThis)";
  const re = new RegExp(botPattern, "i");

  if (userAgent && re.test(userAgent)) {
    console.log("isCrawlerAgent");
    return true;
  }

  // MANUAL TESTING
  const location = _window.location;
  if (location && location.href.includes("_escaped_fragment_")) {
    console.log("isCrawlerAgent _escaped_fragment_");
    return true;
  }

  // CHROME Lighthouse
  if (userAgent && userAgent.includes("Chrome-Lighthouse")) {
    return true;
  }

  return false;
}

// //https://stackoverflow.com/questions/19999388/check-if-user-is-using-ie
// function isIEAgent() {
//   const ua = navigator ? navigator.userAgent : "";

//   const msie = ua.indexOf("MSIE ");
//   if (msie > 0) {
//     // IE 10 or older => return version number
//     return parseInt(ua.substring(msie + 5, ua.indexOf(".", msie)), 10);
//   }

//   const trident = ua.indexOf("Trident/");
//   if (trident > 0) {
//     // IE 11 => return version number
//     const rv = ua.indexOf("rv:");
//     return parseInt(ua.substring(rv + 3, ua.indexOf(".", rv)), 10);
//   }

//   // const edge = ua.indexOf("Edge/");
//   // if (edge > 0) {
//   //    // Edge (IE 12+) => return version number
//   //    return parseInt(ua.substring(edge + 5, ua.indexOf(".", edge)), 10);
//   // }

//   // other browser
//   return false;
// }