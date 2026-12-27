import _window from "@/libraries/window";
import "@/store/locales";
import { windowLoad, requestIdleCallback, appendLink, visibilityUpdate, reload } from "@/assets/js/utils";

export default async function (ctx) {
  console.log("plugins/index");

  // ctx.$vuetify.icons.iconfont = "fa";
  // console.log("ctx.$vuetify", ctx.$vuetify)

  // URL REDIRECTIONS TO MAIN URL
  const location = _window.location;
  if (location && "www.heroesandkillers.com" === location.host) {
    location.replace(location.href.replace(location.host, "heroesandkillers.com"));
    return;
  }

  // // CATCH LOADING ERROR (MAYBE DISK IS FULL?)
  // _window.addEventListener("error", function(error) {
  //   var notVariableError = error.message && 0 === error.message.indexOf("Can't find variable: ");
  //   if (notVariableError && document.readyState != "complete") {
  //     alert(error.message);
  //   }
  // });

  // DEFERRED: (WAIT IDLE)
  (async function () {
    await windowLoad();
    // await timeout(1);
    await requestIdleCallback();

    appendLink("https://unpkg.com/flag-icon-css@3.4.5/css/flag-icon.min.css");

    // PREVENT VUE STUCKED OVERLAY BUG
    if (typeof document != 'undefined') {
      document.body.addEventListener('click', function (event) {
        const target = event.target as HTMLElement;
        if (target && target.matches && target.matches('.v-overlay--active')) {
          console.log('overlay click');
          if (!document.querySelector('.v-dialog--active')) {
            const overlayActive: HTMLElement | null = document.querySelector('.v-overlay--active');
            if (overlayActive) {
              overlayActive.style.zIndex = '-99';
            }
          }
        }
      });
    }
  })();
}

////////////////////////////////////////////////////////////////////////////////
// PREVENT MEMORY LEAK IN SSR CONSOLE
const originalConsoleLog = console.log;
if (!process.client) {
  console.log = notObjectsLog;
  console.warn = notObjectsLog;
  console.error = notObjectsLog;
}

function notObjectsLog(): void {
  const args: any[] = [];
  for (const argument of arguments) {
    if ("string" != typeof argument && "number" != typeof argument && "boolean" != typeof argument) {
      // try {
      //   argument = JSON.stringify(argument)
      // } catch(e) {
      //   //
      // }
      // if(!argument){
      //   continue;
      // }
      // if(argument.length > 500){
      //   continue;
      // }
      continue;
    }
    args.push(argument);
  }
  originalConsoleLog(...args);
}

// RELOAD EVERY 16h AT LEAST
const start = (new Date).getTime();
visibilityUpdate((visible: boolean) => {
  if (!visible) return;
  const now = (new Date).getTime();
  if (now - start > 57600000) { //16h
    reload(false);
  }
});