import _window from "@/libraries/window";
import Vue from "@/libraries/vue";

import { moduleDebug } from "@/assets/js/debug"
import { DOMContentLoaded, windowLoad } from '@/assets/js/utils';

import { Criatura } from "../../../api/src/models/criatura";

declare global {
  interface Window {
    __NUXT__?: {
      data: any[]
    }
  }
}

const indexStore = new Vue({
  name: "Store",
  data() {
    const data = {
      location: {
        city: null as string | null,
        district: null as string | null,
      },
      drawerDialog: {
        model: false
      },
      criaturaDialog: {
        model: false,
        id: "",
        criatura: null as any
      } as { model: boolean, id?: string, criatura?: Criatura}
    };

    return data as typeof data & {
      DOMContentLoaded: true | null;
      windowLoad: true | null;
    };
  },
  asyncComputed: {
    async DOMContentLoaded() {
      await DOMContentLoaded();
      console.log("DOMContentLoaded!!!");
      return true;
    },
    async windowLoad() {
      await windowLoad();
      console.log("windowLoad!!!");
      return true;
    }
  },
  methods: {
    getAsyncData() {
      const nuxtData = _window.__NUXT__?.data;
      const asyncData = (nuxtData && nuxtData.length ? nuxtData[0] : null);
      return asyncData || {};
    }
  }
});

export default indexStore;
moduleDebug(indexStore);