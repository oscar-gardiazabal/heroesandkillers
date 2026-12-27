<template>
  <div class="privacy-page">
    <div class="contenedor">
      <div class="titulo privacy-head">
        <span>{{ $t("privacy.title") }}</span>
        <span class="privacy-updated">{{ $t("privacy.updated") }}</span>
      </div>

      <div class="privacy-body">
        <p class="privacy-lead">{{ $t("privacy.intro") }}</p>

        <section class="privacy-section">
          <h2>{{ $t("privacy.dataTitle") }}</h2>
          <p>{{ $t("privacy.dataBody") }}</p>
        </section>

        <section class="privacy-section">
          <h2>{{ $t("privacy.storageTitle") }}</h2>
          <p>{{ $t("privacy.storageBody") }}</p>
        </section>

        <section class="privacy-section">
          <h2>{{ $t("privacy.deleteTitle") }}</h2>
          <p>{{ $t("privacy.deleteBody") }}</p>
        </section>

        <section class="privacy-section">
          <h2>{{ $t("privacy.contactTitle") }}</h2>
          <p>{{ $t("privacy.contactBody") }}</p>
        </section>
      </div>
    </div>
  </div>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";

export default Vue.extend({
  name: "PrivacidadPage",
});
</script>

<style scoped>
.privacy-page {
  max-width: 820px;
  margin: 0 auto;
}

.privacy-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.privacy-updated {
  font-size: 11px;
  font-weight: 600;
  opacity: 0.85;
}

.privacy-body {
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.privacy-lead {
  margin: 0;
  color: var(--hk-text);
  font-size: 14px;
  line-height: 1.6;
}

.privacy-section h2 {
  margin: 0 0 6px;
  color: var(--hk-gold-bright);
  font-size: 15px;
  font-weight: 700;
}

.privacy-section p {
  margin: 0;
  color: var(--hk-text-muted);
  font-size: 13.5px;
  line-height: 1.6;
}
</style>
