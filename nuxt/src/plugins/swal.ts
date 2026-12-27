import Vue from "vue";
import swal from "sweetalert";

// https://typescript.nuxtjs.org/cookbook/plugins.html#i-inject-into-vue-instances
declare module 'vue/types/vue' {
  interface VueConstructor {
    $swal?: typeof swal //NOT AVAILABLE IN SSR
  }
}

Vue.$swal = swal;