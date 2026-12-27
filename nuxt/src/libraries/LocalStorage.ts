/*
PREVENT THROW ERRORS IF NOT ENOUGH AVAILABLE SPACE ON 'setItem()'
*/

// TRY ALWAYS 'NativeStorage' TO PREVENT WEBVIEW LOCAL-STORAGE CLEAN USER AUTH
declare global {
  interface Window {
    NativeStorage?: any;
  }
}

export default {
  getItem(key: string): string | null {
    let item = null;

    // CORDOVA PLUGIN
    const NativeStorage = "undefined" != typeof window ? window.NativeStorage : null;
    if (NativeStorage) {
      try {
        item = NativeStorage.getItem(key);
      } catch (e) {
        // do nothing
      }
    }
    if (item) {
      return item;
    }

    // BROWSER
    try {
      return localStorage.getItem(key);
    } catch (e) {
      // do nothing
    }

    return null;
  },
  setItem(key: string, value: string): void {
    // CORDOVA PLUGIN
    const NativeStorage = "undefined" != typeof window ? window.NativeStorage : null;
    if (NativeStorage) {
      try {
        localStorage.setItem(key, value);
      } catch (e) {
        //
      }
    }

    // BROWSER
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      // DYNAMIC IMPORT, PREVENT LOOP IMPORTS
      // import("@/assets/js/report").then(function(report) {
      //   report.silentReport(e, { key, value });
      // });
    }
  },
  removeItem(key: string): void {
    // CORDOVA PLUGIN
    const NativeStorage = "undefined" != typeof window ? window.NativeStorage : null;
    if (NativeStorage) {
      try {
        localStorage.removeItem(key);
      } catch (e) {
        // do nothing
      }
    }

    // BROWSER
    try {
      localStorage.removeItem(key);
    } catch (e) {
      // do nothing
    }
  }
};