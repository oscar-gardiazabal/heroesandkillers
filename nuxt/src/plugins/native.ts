import axios from "@/libraries/axios";
import { persistent } from "@/assets/js/storage";
import { initNativeBridge } from "@/libraries/native";
import usersStore from "@/store/users";

export default (ctx: any): void => {
  if (!process.client) return;

  initNativeBridge({
    router: ctx.app && ctx.app.router,
    async onAuthToken(token: string, redirect?: string) {
      const Authorization = "Bearer " + token;
      await persistent.setItem("Authorization", Authorization);
      axios.defaults.headers.Authorization = Authorization;
      axios.defaults.headers.common.Authorization = Authorization;
      await usersStore.reset(Authorization);

      const router = ctx.app && ctx.app.router;
      if (router) {
        router.replace(redirect || "/").catch(() => {});
      }
    },
  });
};
