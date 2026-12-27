<template>
  <v-container style="text-align: center">
    redirigiendo..
  </v-container>
</template>

<script lang="ts">
import _window from "@/libraries/window";
import Vue from "@/libraries/vue";
import axios from "@/libraries/axios";

import { persistent } from "@/assets/js/storage";

import usersStore from "@/store/users";

export default Vue.extend({
  name: "Logged",
  async beforeCreate() {
    if (!process.client) return; // WAIT FOR CLIENT TO STORE LOCALLY

    const route = this.$route;

    // AUTHORIZATION
    const accessToken = route.query.access_token;
    const Authorization = accessToken ? "Bearer " + accessToken : "";
    if (Authorization) {
      await persistent.setItem("Authorization", Authorization);
      axios.defaults.headers.Authorization = Authorization;
      await usersStore.reset(Authorization);
    }

    const redirect = route.query.redirect
      ? "" + route.query.redirect
      : "/" || "/";

    this.$router.replace(redirect).catch(() => {});
  },
});
</script>