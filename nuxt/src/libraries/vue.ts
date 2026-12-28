import Vue from "vue";
import AsyncComputed from "vue-async-computed";

import { capitalize, formatNumber, formatPrice } from "@/assets/js/utils";

Vue.config.productionTip = false;
Vue.config.devtools = process.env.NODE_ENV === "development";
// Vue.config.performance = true; //DEBUG

Vue.use(AsyncComputed, {
  // useRawError: true,
  // errorHandler(err, vm, stack) {
  //   console.log("AsyncComputed errorHandler", err, vm, stack);
  //   error(err, {
  //     stack
  //   });
  // }
} as any);

Vue.filter("capitalize", function (str) {
  return capitalize(str);
});
Vue.filter("formatNumber", function (value) {
  return formatNumber(value);
});
Vue.filter("formatPrice", function (value) {
  return formatPrice(value);
});
Vue.filter("lowerCase", function (txt) {
  return txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase();
});
Vue.filter("datetime", function (txt) {
  if (!txt) {
    return "";
  }
  return new Date(txt * 1000).toLocaleString("default", { hour12: false });
});
Vue.filter("date", function (txt) {
  if (txt < 10) {
    return "";
  }
  const datetme = new Date(txt * 1000).toLocaleString("default", { hour12: false });
  return datetme.split(" ")[0];
});

Vue.directive("focus", {
  inserted(el) {
    Vue.nextTick(function () {
      el.focus();
    });
  }
});

export default Vue;

///////////////////////////////////////////////////////////////
// VUE ERRORS

// VUE ERROR
// const errorHandlerIntercepted = Vue.config.errorHandler;
// Vue.config.errorHandler = function (err: Error | any, vm, info) {
//   console.warn("Intercepted errorHandler Vue err: ", err, info);
// report(msg, {
//   from: "Vue.config.errorHandler",
//   level: "error"
// });
//   errorHandlerIntercepted(err, vm, info); //throw console.error
// };

// PREVENT "DEVELOPMENT VUE WARNINGS" POPUP TO USER
Vue.config.warnHandler = function (msg, vm, trace) {
  // swErrorCheck(msg);
  console.warn("Intercepted errorHandler Vue warn: ", msg, trace);
  // report(msg, {
  //   from: "Vue.config.warnHandler",
  //   level: "warning"
  // });
};