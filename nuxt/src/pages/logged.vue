<template>
  <v-container style="text-align: center">
    redirigiendo..
  </v-container>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";

import { persistent } from "@/assets/js/storage";
import usersStore from "@/store/users";

export default Vue.extend({
  name: "Logged",
  async mounted() {
    if (!process.client) return;

    const route = this.$route;
    const rawToken = route.query.access_token;
    const accessToken = typeof rawToken === "string" ? rawToken.trim() : "";

    if (accessToken) {
      const Authorization = "Bearer " + accessToken;
      await persistent.setItem("Authorization", Authorization);
      axios.defaults.headers.Authorization = Authorization;
      if (axios.defaults.headers.common) {
        axios.defaults.headers.common.Authorization = Authorization;
      }

      if (typeof BroadcastChannel !== "undefined") {
        try {
          const bc = new BroadcastChannel("hk_auth");
          bc.postMessage({ action: "access_token", token: accessToken });
          bc.close();
        } catch (_) {}
      }

      if (typeof window !== "undefined" && window.opener && !window.opener.closed) {
        try {
          window.opener.postMessage(
            { action: "access_token", token: accessToken },
            window.location.origin
          );
          window.close();
          return;
        } catch (_) {}
      }

      if (typeof window !== "undefined" && window.name === "hk_oauth_popup") {
        try {
          window.close();
        } catch (_) {}
      }

      await usersStore.reset(Authorization);
    }

    const rawRedirect = typeof route.query.redirect === "string" ? route.query.redirect : "/";
    const safeRedirect =
      rawRedirect.startsWith("/") && !rawRedirect.startsWith("//") ? rawRedirect : "/";

    this.$router.replace(safeRedirect).catch(() => {});
  },
});
</script>