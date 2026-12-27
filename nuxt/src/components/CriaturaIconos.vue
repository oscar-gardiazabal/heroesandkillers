<template>
  <span class="criatura-iconos">
    <v-tooltip
      v-for="ico in iconos"
      :key="ico.key"
      top
      open-delay="80"
      content-class="hk-tooltip"
    >
      <template v-slot:activator="{ on, attrs }">
        <v-icon
          v-if="ico.mdiIcon"
          class="criatura-icono criatura-icono-mdi"
          :aria-label="ico.tooltip"
          v-bind="attrs"
          v-on="on"
        >
          {{ ico.mdiIcon }}
        </v-icon>
        <img
          v-else
          :src="ico.src"
          :alt="ico.label"
          :aria-label="ico.tooltip"
          class="criatura-icono"
          v-bind="attrs"
          v-on="on"
        />
      </template>
      <div class="hk-tooltip-body">
        <div class="hk-tooltip-title">{{ ico.category }}: {{ ico.label }}</div>
        <div v-if="ico.desc" class="hk-tooltip-desc">{{ ico.desc }}</div>
      </div>
    </v-tooltip>
  </span>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import { getClaseImg, getClaseName } from "@/assets/js/common";
import localesStore from "@/store/locales";

const CLASE_MDI: Record<string, string> = {
  shinobi: "mdi-ninja",
  healer: "mdi-heart-plus",
  paladin: "mdi-shield",
};

function normalizeKey(val?: string): string {
  return String(val || "").trim().toLowerCase();
}

function lookupTrait(categoryKey: string, prefix: string, rawKey: string): { label: string; desc: string; category: string } {
  const category = localesStore.t(categoryKey);
  const labelKey = `${prefix}.${rawKey}`;
  const descKey = `${prefix}.${rawKey}Desc`;
  const translatedLabel = localesStore.t(labelKey);
  const label = translatedLabel !== labelKey ? translatedLabel : rawKey;
  const translatedDesc = localesStore.t(descKey);
  const desc = translatedDesc !== descKey ? translatedDesc : "";
  return { category, label, desc };
}

export default Vue.extend({
  name: "CriaturaIconos",
  props: {
    criatura: {
      type: Object,
      required: true,
    },
  },
  computed: {
    iconos(): Array<{
      key: string;
      src: string;
      mdiIcon?: string;
      category: string;
      label: string;
      desc?: string;
      tooltip: string;
    }> {
      const c = this.criatura || {};
      const list: Array<{
        key: string;
        src: string;
        mdiIcon?: string;
        category: string;
        label: string;
        desc?: string;
        tooltip: string;
      }> = [];

      const razaRaw = normalizeKey(c.raza);
      const razaKey = razaRaw === "duende" ? "goblin" : razaRaw;
      if (razaKey) {
        const meta = lookupTrait("cat.race", "race", razaKey);
        list.push({
          key: "raza-" + razaKey,
          src: "/img/iconos/criaturas/" + razaKey + ".png",
          category: meta.category,
          label: meta.label,
          desc: meta.desc,
          tooltip: `${meta.category}: ${meta.label}${meta.desc ? " — " + meta.desc : ""}`,
        });
      }

      const claseRaw = normalizeKey(getClaseName(c.clases || "") || c.clase);
      if (c.clases || claseRaw) {
        const classKey = claseRaw || "barbaro";
        const meta = lookupTrait("cat.class", "class", classKey);
        const mdiIcon = CLASE_MDI[classKey];
        list.push({
          key: "clase-" + classKey,
          src: mdiIcon ? "" : "/" + getClaseImg(c.clases || classKey),
          mdiIcon,
          category: meta.category,
          label: meta.label,
          desc: meta.desc,
          tooltip: `${meta.category}: ${meta.label}${meta.desc ? " — " + meta.desc : ""}`,
        });
      }

      const elemKey = normalizeKey(c.elemento);
      if (elemKey) {
        const meta = lookupTrait("cat.element", "elem", elemKey);
        list.push({
          key: "elem-" + elemKey,
          src: "/img/iconos/elementos/" + elemKey + ".png",
          category: meta.category,
          label: meta.label,
          desc: meta.desc,
          tooltip: `${meta.category}: ${meta.label}${meta.desc ? " — " + meta.desc : ""}`,
        });
      }

      const mutaKey = normalizeKey(c.mutacion);
      if (mutaKey) {
        const meta = lookupTrait("cat.mutation", "muta", mutaKey);
        list.push({
          key: "muta-" + mutaKey,
          src: "/img/iconos/mutaciones/" + mutaKey + ".png",
          category: meta.category,
          label: meta.label,
          desc: meta.desc,
          tooltip: `${meta.category}: ${meta.label}${meta.desc ? " — " + meta.desc : ""}`,
        });
      }

      return list;
    },
  },
});
</script>

<style scoped>
.criatura-iconos {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  vertical-align: middle;
  white-space: nowrap;
}

.criatura-icono {
  display: inline-block;
  width: 24px;
  height: 24px;
  object-fit: contain;
  cursor: help;
  transition: transform 120ms ease;
}

.criatura-icono-mdi {
  display: inline-flex !important;
  align-items: center;
  justify-content: center;
  font-size: 20px !important;
  color: #ffd56b !important;
}

.criatura-icono:hover {
  transform: scale(1.15);
}
</style>
