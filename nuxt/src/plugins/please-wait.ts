import pleaseWait from "please-wait";

declare global {
  interface Window {
    pleaseWait?: typeof pleaseWait;
  }
}

window.pleaseWait = pleaseWait.pleaseWait;