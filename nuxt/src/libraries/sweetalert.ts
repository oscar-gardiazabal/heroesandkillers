import Vue from "@/libraries/vue";
import { SweetAlert } from "sweetalert/typings/core";

export default async function swal(...args: Parameters<SweetAlert>): ReturnType<SweetAlert> {
  const swal = Vue.$swal;

  // SSR
  if (!swal) {
    console.log("!swal", Object.keys(Vue), Vue);
    return Promise.reject();
  }

  return swal(...args);
}