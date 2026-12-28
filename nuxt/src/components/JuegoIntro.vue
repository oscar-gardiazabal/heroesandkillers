<template>
  <div class="intro-wrap">
    <section class="intro-hero">
      <img
        src="/img/intro/hero-arena.jpg"
        :alt="$t('intro.heroAlt')"
        class="intro-hero-bg"
        width="1280"
        height="720"
        fetchpriority="high"
      />
      <div class="intro-hero-scrim" />
      <div class="intro-hero-grid">
        <div class="intro-hero-content">
          <div class="intro-hero-badge">
            <span class="intro-hero-dot" aria-hidden="true" />
            <span>{{ $t("intro.badge") }}</span>
          </div>

          <h1 class="intro-hero-heading">
            <img
              src="/img/interfaz/tituloH.png"
              alt="Heroes & Killers"
              class="intro-hero-logo"
              width="916"
              height="134"
              fetchpriority="high"
            />
          </h1>

          <p class="intro-hero-sub">
            {{ $t("intro.subtitle") }}
          </p>

          <div class="intro-hero-actions">
            <button type="button" class="intro-cta-primary" @click="$emit('login')">
              <v-icon small>{{ isIOS ? "mdi-sword-cross" : "mdi-google" }}</v-icon>
              <span>{{ isIOS ? $t("intro.playNow") : $t("intro.playGoogle") }}</span>
            </button>
            <nuxt-link to="/mazmorras" class="intro-cta-secondary">
              <v-icon small>mdi-gavel</v-icon>
              <span>{{ $t("intro.exploreDungeons") }}</span>
            </nuxt-link>
          </div>

          <div class="intro-hero-stats">
            <div v-for="stat in heroStats" :key="stat.label" class="intro-stat-chip">
              <strong>{{ stat.value }}</strong>
              <span>{{ stat.label }}</span>
            </div>
          </div>
        </div>

        <aside class="intro-hero-aside">
          <div class="intro-loop-card">
            <div class="intro-loop-head">
              <div class="intro-loop-title-wrap">
                <v-icon small class="intro-loop-title-icon">mdi-sword-cross</v-icon>
                <span>{{ $t("intro.loopTitle") }}</span>
              </div>
              <span class="intro-loop-pill">{{ $t("intro.loopBadge") }}</span>
            </div>

            <div class="intro-loop-steps">
              <div v-for="(step, idx) in loopSteps" :key="step.title" class="intro-loop-step">
                <div class="intro-loop-num">{{ idx + 1 }}</div>
                <div class="intro-loop-copy">
                  <strong>{{ step.title }}</strong>
                  <span>{{ step.desc }}</span>
                </div>
              </div>
            </div>

            <div class="intro-loop-roster">
              <div
                v-for="unit in featuredSpecials"
                :key="unit.cls"
                class="intro-loop-unit"
                :title="`${unit.race} · ${unit.cls}`"
              >
                <div class="intro-loop-sprite">
                  <div class="intro-loop-sprite-inner" :style="spriteStyle(unit.row, 3)" />
                </div>
                <img
                  :src="unit.elem"
                  :alt="unit.cls"
                  class="intro-loop-elem"
                  width="18"
                  height="18"
                />
                <span class="intro-loop-unit-name">{{ unit.cls }}</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </section>

    <div class="intro-body">
      <section class="intro-pillars">
        <div v-for="pillar in pillars" :key="pillar.title" class="intro-feature-card">
          <div class="intro-feature-icon-wrap">
            <v-icon class="intro-feature-icon">{{ pillar.icon }}</v-icon>
          </div>
          <div class="intro-feature-copy">
            <div class="intro-feature-head">
              <strong>{{ pillar.title }}</strong>
              <span class="intro-feature-tag">{{ pillar.tag }}</span>
            </div>
            <p class="intro-feature-desc">{{ pillar.desc }}</p>
          </div>
        </div>
      </section>

    <section class="contenedor intro-roster">
      <div class="titulo">{{ $t("intro.racesTitle") }}</div>
      <div class="intro-base-classes">
        <div v-for="cls in baseClasses" :key="cls.name" class="intro-base-class-pill">
          <img :src="cls.icon" :alt="cls.name" class="intro-mini-icon" />
          <div>
            <strong>{{ cls.name }}:</strong>
            <span>{{ cls.desc }}</span>
          </div>
        </div>
      </div>
      <div class="intro-roster-grid">
        <div v-for="race in races" :key="race.key" class="intro-race-card">
          <div class="intro-race-art-wrap">
            <img :src="race.art" :alt="race.name" class="intro-race-art" loading="lazy" />
            <span class="intro-race-art-tag">{{ race.special }}</span>
          </div>
          <div class="intro-race-sprites">
            <div class="intro-sprite-tile" :style="spriteStyle(race.row, 0)" :title="$t('class.barbaro')" />
            <div class="intro-sprite-tile" :style="spriteStyle(race.row, 1)" :title="$t('class.arquero')" />
            <div class="intro-sprite-tile" :style="spriteStyle(race.row, 2)" :title="$t('class.mago')" />
            <div class="intro-sprite-tile intro-sprite-special" :style="spriteStyle(race.row, 3)" :title="race.special" />
          </div>
          <div class="intro-race-info">
            <div class="intro-race-name">
              <img :src="race.icon" :alt="race.name" class="intro-mini-icon" />
              <span>{{ race.name }}</span>
            </div>
            <div class="intro-race-special">{{ $t("intro.specialLabel") }} <strong>{{ race.special }}</strong></div>
            <p class="intro-race-desc">{{ race.desc }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="intro-traits">
      <div v-for="section in traitSections" :key="section.title" class="contenedor intro-trait-box">
        <div class="titulo">{{ section.title }}</div>
        <div class="intro-visual-grid">
          <div v-for="item in section.items" :key="item.name" class="intro-visual-card">
            <div class="intro-visual-art-wrap">
              <img :src="item.art" :alt="item.name" class="intro-visual-art" loading="lazy" />
              <div class="intro-visual-scrim" />
              <div class="intro-visual-badge">
                <img :src="item.icon" :alt="item.name" class="intro-mini-icon" />
                <span>{{ item.name }}</span>
              </div>
            </div>
            <div class="intro-visual-desc">{{ item.desc }}</div>
          </div>
        </div>
      </div>
    </section>
    </div>

    <footer class="intro-footer">
      <div class="intro-footer-inner">
        <div class="intro-footer-main">
          <div class="intro-footer-brand">
            <img
              src="/img/interfaz/tituloH.png"
              alt="Heroes & Killers"
              class="intro-footer-logo"
              width="916"
              height="134"
              loading="lazy"
            />
            <p class="intro-footer-desc">{{ $t("intro.footerDesc") }}</p>
          </div>

          <div class="intro-footer-actions">
            <button type="button" class="intro-cta-primary" @click="$emit('login')">
              <v-icon small>{{ isIOS ? "mdi-sword-cross" : "mdi-google" }}</v-icon>
              <span>{{ isIOS ? $t("intro.playNow") : $t("intro.playGoogle") }}</span>
            </button>
            <nuxt-link to="/mazmorras" class="intro-cta-secondary">
              <v-icon small>mdi-gavel</v-icon>
              <span>{{ $t("intro.exploreDungeons") }}</span>
            </nuxt-link>
          </div>
        </div>

        <div class="intro-footer-bottom">
          <span class="intro-footer-copy">© {{ currentYear }} Heroes &amp; Killers</span>

          <div class="intro-footer-links">
            <nuxt-link to="/privacidad" class="intro-footer-btn" style="text-decoration: none">
              <v-icon x-small>mdi-shield-check</v-icon>
              <span>{{ $t("nav.privacy") }}</span>
            </nuxt-link>
            <button
              type="button"
              class="intro-footer-btn"
              :title="$t('hud.switchLang')"
              @click="toggleLang"
            >
              <v-icon x-small>mdi-translate</v-icon>
              <span>ES · EN ({{ currentLang.toUpperCase() }})</span>
            </button>
            <button type="button" class="intro-footer-btn" @click="scrollToTop">
              <v-icon x-small>mdi-arrow-up</v-icon>
              <span>{{ $t("intro.backToTop") }}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  </div>
</template>

<script lang="ts">
import Vue from "@/libraries/vue";
import localesStore from "@/store/locales";
import { isIOSNative } from "@/libraries/native";

export default Vue.extend({
  name: "JuegoIntro",
  data() {
    return {
      isIOS: false,
    };
  },
  mounted() {
    this.isIOS = isIOSNative();
  },
  computed: {
    heroStats(): Array<{ value: string; label: string }> {
      return [
        { value: "3", label: localesStore.t("intro.statRaces") },
        { value: "6", label: localesStore.t("intro.statClasses") },
        { value: "3×5", label: localesStore.t("intro.statGrid") },
        { value: "10", label: localesStore.t("intro.statClubs") },
      ];
    },
    loopSteps(): Array<{ title: string; desc: string }> {
      return [
        { title: localesStore.t("intro.loopStep1Title"), desc: localesStore.t("intro.loopStep1Desc") },
        { title: localesStore.t("intro.loopStep2Title"), desc: localesStore.t("intro.loopStep2Desc") },
        { title: localesStore.t("intro.loopStep3Title"), desc: localesStore.t("intro.loopStep3Desc") },
      ];
    },
    featuredSpecials(): Array<{ row: number; race: string; cls: string; elem: string }> {
      return [
        {
          row: 0,
          race: localesStore.t("race.humano"),
          cls: localesStore.t("class.shinobi"),
          elem: "/img/iconos/elementos/rayo.png",
        },
        {
          row: 1,
          race: localesStore.t("race.goblin"),
          cls: localesStore.t("intro.unitHealer"),
          elem: "/img/iconos/elementos/naturaleza.png",
        },
        {
          row: 2,
          race: localesStore.t("race.muerto"),
          cls: localesStore.t("class.paladin"),
          elem: "/img/iconos/elementos/fuego.png",
        },
      ];
    },
    pillars(): Array<{ icon: string; title: string; tag: string; desc: string }> {
      return [
        {
          icon: "mdi-trophy",
          title: localesStore.t("intro.pillar1Title"),
          tag: localesStore.t("intro.pillar1Tag"),
          desc: localesStore.t("intro.pillar1Desc"),
        },
        {
          icon: "mdi-dumbbell",
          title: localesStore.t("intro.pillar2Title"),
          tag: localesStore.t("intro.pillar2Tag"),
          desc: localesStore.t("intro.pillar2Desc"),
        },
        {
          icon: "mdi-chess-knight",
          title: localesStore.t("intro.pillar3Title"),
          tag: localesStore.t("intro.pillar3Tag"),
          desc: localesStore.t("intro.pillar3Desc"),
        },
        {
          icon: "mdi-gavel",
          title: localesStore.t("intro.pillar4Title"),
          tag: localesStore.t("intro.pillar4Tag"),
          desc: localesStore.t("intro.pillar4Desc"),
        },
      ];
    },
    baseClasses(): Array<{ name: string; icon: string; desc: string }> {
      return [
        { name: localesStore.t("class.barbaro"), icon: "/img/iconos/criaturas/guerrero.png", desc: localesStore.t("intro.baseBarbaro") },
        { name: localesStore.t("class.arquero"), icon: "/img/iconos/criaturas/arquero.png", desc: localesStore.t("intro.baseArquero") },
        { name: localesStore.t("class.mago"), icon: "/img/iconos/criaturas/mago.png", desc: localesStore.t("intro.baseMago") },
      ];
    },
    races(): Array<{ key: string; row: number; name: string; art: string; icon: string; special: string; desc: string }> {
      return [
        {
          key: "humano",
          row: 0,
          name: localesStore.t("race.humano"),
          art: "/img/intro/race-humano.jpg",
          icon: "/img/iconos/criaturas/humano.png",
          special: localesStore.t("class.shinobi"),
          desc: localesStore.t("intro.raceHumanoDesc"),
        },
        {
          key: "goblin",
          row: 1,
          name: localesStore.t("race.goblin"),
          art: "/img/intro/race-goblin.jpg",
          icon: "/img/iconos/criaturas/goblin.png",
          special: localesStore.t("class.healer"),
          desc: localesStore.t("intro.raceGoblinDesc"),
        },
        {
          key: "muerto",
          row: 2,
          name: localesStore.t("race.muerto"),
          art: "/img/intro/race-muerto.jpg",
          icon: "/img/iconos/criaturas/muerto.png",
          special: localesStore.t("class.paladin"),
          desc: localesStore.t("intro.raceMuertoDesc"),
        },
      ];
    },
    traitSections(): Array<{ title: string; items: Array<{ name: string; art: string; icon: string; desc: string }> }> {
      return [
        {
          title: localesStore.t("intro.elementsTitle"),
          items: [
            { name: localesStore.t("elem.fuego"), art: "/img/intro/elem-fuego.jpg", icon: "/img/iconos/elementos/fuego.png", desc: localesStore.t("elem.fuegoDesc") },
            { name: localesStore.t("elem.hielo"), art: "/img/intro/elem-hielo.jpg", icon: "/img/iconos/elementos/hielo.png", desc: localesStore.t("elem.hieloDesc") },
            { name: localesStore.t("elem.rayo"), art: "/img/intro/elem-rayo.jpg", icon: "/img/iconos/elementos/rayo.png", desc: localesStore.t("elem.rayoDesc") },
            { name: localesStore.t("elem.veneno"), art: "/img/intro/elem-veneno.jpg", icon: "/img/iconos/elementos/veneno.png", desc: localesStore.t("elem.venenoDesc") },
            { name: localesStore.t("elem.piedra"), art: "/img/intro/elem-piedra.jpg", icon: "/img/iconos/elementos/piedra.png", desc: localesStore.t("elem.piedraDesc") },
            { name: localesStore.t("elem.naturaleza"), art: "/img/intro/elem-naturaleza.jpg", icon: "/img/iconos/elementos/naturaleza.png", desc: localesStore.t("elem.naturalezaDesc") },
          ],
        },
        {
          title: localesStore.t("intro.mutationsTitle"),
          items: [
            { name: localesStore.t("muta.alas"), art: "/img/intro/muta-alas.jpg", icon: "/img/iconos/mutaciones/alas.png", desc: localesStore.t("muta.alasDesc") },
            { name: localesStore.t("muta.ojos"), art: "/img/intro/muta-ojos.jpg", icon: "/img/iconos/mutaciones/ojos.png", desc: localesStore.t("muta.ojosDesc") },
            { name: localesStore.t("muta.marca"), art: "/img/intro/muta-marca.jpg", icon: "/img/iconos/mutaciones/marca.png", desc: localesStore.t("muta.marcaDesc") },
            { name: localesStore.t("muta.puas"), art: "/img/intro/muta-puas.jpg", icon: "/img/iconos/mutaciones/puas.png", desc: localesStore.t("muta.puasDesc") },
            { name: localesStore.t("muta.cuernos"), art: "/img/intro/muta-cuernos.jpg", icon: "/img/iconos/mutaciones/cuernos.png", desc: localesStore.t("muta.cuernosDesc") },
            { name: localesStore.t("muta.escamas"), art: "/img/intro/muta-escamas.jpg", icon: "/img/iconos/mutaciones/escamas.png", desc: localesStore.t("muta.escamasDesc") },
          ],
        },
      ];
    },
    currentLang(): string {
      return localesStore.currentLang;
    },
    currentYear(): number {
      return new Date().getFullYear();
    },
  },
  methods: {
    toggleLang(): void {
      localesStore.toggleLang();
    },
    scrollToTop(): void {
      if (typeof window !== "undefined") {
        const el = this.$el as HTMLElement | undefined;
        if (el && typeof el.scrollIntoView === "function") {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    },
    spriteStyle(row: number, col: number): Record<string, string> {
      const posX = (col / 3) * 100;
      const posY = (row / 2) * 100;
      return {
        backgroundImage: "url('/img/alineacion/clase.png')",
        backgroundSize: "400% 300%",
        backgroundPosition: `${posX}% ${posY}%`,
      };
    },
  },
});
</script>

<style scoped>
.intro-wrap {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.intro-body {
  width: 100%;
  max-width: 1220px;
  margin-inline: auto;
  padding: 0 14px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.intro-hero {
  position: relative;
  width: 100%;
  min-height: 390px;
  padding: clamp(28px, 3.6vw, 44px) 14px;
  display: flex;
  align-items: stretch;
  overflow: hidden;
  border-bottom: 1px solid rgba(212, 166, 74, 0.35);
  box-shadow: 0 10px 28px rgba(0, 0, 0, 0.45);
}

.intro-hero-bg {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: 60% 34%;
  z-index: 0;
  transform: scale(1.02);
}

.intro-hero-scrim {
  position: absolute;
  inset: 0;
  z-index: 1;
  background:
    linear-gradient(
      95deg,
      rgba(16, 12, 8, 0.94) 0%,
      rgba(16, 12, 8, 0.82) 42%,
      rgba(16, 12, 8, 0.34) 72%,
      rgba(16, 12, 8, 0.64) 100%
    ),
    linear-gradient(
      180deg,
      rgba(16, 12, 8, 0.3) 0%,
      transparent 40%,
      rgba(16, 12, 8, 0.84) 100%
    );
}

.intro-hero-grid {
  position: relative;
  z-index: 2;
  width: 100%;
  max-width: 1192px;
  margin-inline: auto;
  display: grid;
  grid-template-columns: 1fr;
  align-items: end;
  gap: 20px;
}

.intro-hero-content {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  text-align: left;
  gap: 12px;
  max-width: 560px;
}

.intro-hero-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(21, 16, 11, 0.82);
  border: 1px solid rgba(255, 213, 107, 0.52);
  color: var(--hk-gold-bright);
  backdrop-filter: blur(6px);
}

.intro-hero-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #ffd56b;
  box-shadow: 0 0 8px rgba(255, 213, 107, 0.9);
}

.intro-hero-heading {
  margin: 2px 0 0;
  width: 100%;
  max-width: 470px;
  line-height: 0;
}

.intro-hero-logo {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 916 / 134;
  object-fit: contain;
  object-position: left center;
  filter: drop-shadow(0 6px 18px rgba(0, 0, 0, 0.95))
    drop-shadow(0 0 22px rgba(255, 200, 74, 0.25));
}

.intro-hero-sub {
  margin: 0;
  max-width: 520px;
  color: var(--hk-text);
  font-size: clamp(0.9rem, 0.84rem + 0.3vw, 1rem);
  line-height: 1.55;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.92);
}

.intro-hero-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-start;
  gap: 10px;
  margin-top: 4px;
}

.intro-cta-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin: 0;
  padding: 10px 16px;
  min-height: 42px;
  border-radius: 8px;
  border: 1px solid #ffd87d;
  background: linear-gradient(180deg, #dfb04d 0%, #b88424 100%);
  color: #1c1309;
  font-size: 13px;
  font-weight: 700;
  line-height: 1.2;
  cursor: pointer;
  box-shadow: 0 6px 18px rgba(255, 200, 74, 0.24);
  transition: filter 140ms ease, transform 140ms ease, box-shadow 140ms ease;
}

.intro-cta-primary:hover {
  filter: brightness(1.08);
  transform: translateY(-1px);
  box-shadow: 0 8px 22px rgba(255, 200, 74, 0.34);
}

.intro-cta-primary:active {
  transform: translateY(1px);
}

.intro-cta-primary .v-icon {
  color: #1c1309 !important;
}

.intro-cta-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  min-height: 42px;
  border-radius: 8px;
  border: 1px solid var(--hk-border-strong);
  background: rgba(21, 16, 11, 0.72);
  color: var(--hk-text);
  font-size: 13px;
  font-weight: 700;
  line-height: 1.2;
  text-decoration: none;
  backdrop-filter: blur(6px);
  transition: background-color 140ms ease, border-color 140ms ease;
}

.intro-cta-secondary:hover {
  background: rgba(212, 166, 74, 0.16);
  border-color: var(--hk-gold-bright);
}

.intro-hero-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
  width: 100%;
  max-width: 470px;
  margin-top: 6px;
}

.intro-stat-chip {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(21, 16, 11, 0.76);
  border: 1px solid rgba(212, 166, 74, 0.26);
  backdrop-filter: blur(6px);
}

.intro-stat-chip strong {
  color: var(--hk-gold-bright);
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.1;
}

.intro-stat-chip span {
  color: var(--hk-text-muted);
  font-size: 0.69rem;
  font-weight: 600;
  line-height: 1.2;
}

.intro-hero-aside {
  display: flex;
  justify-content: flex-start;
  width: 100%;
}

.intro-loop-card {
  width: 100%;
  max-width: 340px;
  border-radius: 10px;
  background: rgba(18, 13, 9, 0.84);
  border: 1px solid rgba(255, 213, 107, 0.36);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(10px);
  overflow: hidden;
}

.intro-loop-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 9px 12px;
  background: linear-gradient(90deg, rgba(212, 166, 74, 0.22), rgba(212, 166, 74, 0.08));
  border-bottom: 1px solid rgba(255, 213, 107, 0.2);
}

.intro-loop-title-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--hk-gold-bright);
  font-size: 0.76rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.intro-loop-title-icon {
  color: var(--hk-gold-bright) !important;
}

.intro-loop-pill {
  font-size: 0.65rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(255, 213, 107, 0.14);
  border: 1px solid rgba(255, 213, 107, 0.35);
  color: var(--hk-gold-bright);
}

.intro-loop-steps {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
}

.intro-loop-step {
  display: flex;
  align-items: center;
  gap: 10px;
}

.intro-loop-num {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: rgba(255, 213, 107, 0.16);
  border: 1px solid rgba(255, 213, 107, 0.45);
  color: var(--hk-gold-bright);
  font-size: 0.75rem;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.intro-loop-copy {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.intro-loop-copy strong {
  color: var(--hk-text);
  font-size: 0.78rem;
  font-weight: 700;
  line-height: 1.2;
}

.intro-loop-copy span {
  color: var(--hk-text-muted);
  font-size: 0.7rem;
  line-height: 1.25;
}

.intro-loop-roster {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
  padding: 0 12px 11px;
}

.intro-loop-unit {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 3px;
  padding: 6px 4px;
  border-radius: 8px;
  background: rgba(255, 240, 210, 0.05);
  border: 1px solid rgba(212, 166, 74, 0.22);
}

.intro-loop-sprite {
  width: 50px;
  height: 50px;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
}

.intro-loop-sprite-inner {
  width: 100%;
  height: 100%;
  background-repeat: no-repeat;
  transform: scale(1.52);
  transform-origin: center 54%;
}

.intro-loop-elem {
  position: absolute;
  top: 4px;
  right: 4px;
  width: 16px;
  height: 16px;
  object-fit: contain;
}

.intro-loop-unit-name {
  font-size: 0.68rem;
  font-weight: 700;
  color: var(--hk-gold-bright);
  text-align: center;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}

@media (min-width: 860px) {
  .intro-hero {
    min-height: 390px;
  }

  .intro-hero-grid {
    grid-template-columns: minmax(0, 1.35fr) minmax(270px, 330px);
    align-items: end;
  }

  .intro-hero-aside {
    justify-content: flex-end;
  }
}

@media (max-width: 859px) {
  .intro-hero-content,
  .intro-hero-sub,
  .intro-hero-stats,
  .intro-loop-card {
    max-width: none;
    width: 100%;
  }
}

@media (max-width: 599px) {
  .intro-hero-actions {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .intro-cta-primary,
  .intro-cta-secondary {
    width: 100%;
    padding-inline: 10px;
    font-size: 12.5px;
    white-space: nowrap;
  }
}

@media (max-width: 520px) {
  .intro-hero-badge {
    font-size: 0.64rem;
    letter-spacing: 0.05em;
    padding: 4px 10px;
  }

  .intro-hero-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 350px) {
  .intro-hero-actions {
    grid-template-columns: 1fr;
  }
}

.intro-pillars {
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
}

.intro-feature-card {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--hk-radius);
  background: linear-gradient(180deg, var(--hk-surface-alt) 0%, var(--hk-surface) 100%);
  border: 1px solid var(--hk-border);
  box-shadow: 0 6px 16px rgba(0, 0, 0, 0.28);
}

.intro-feature-icon-wrap {
  width: 38px;
  height: 38px;
  border-radius: 9px;
  background: rgba(212, 166, 74, 0.14);
  border: 1px solid rgba(255, 213, 107, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.intro-feature-icon {
  color: var(--hk-gold-bright) !important;
  font-size: 20px !important;
}

.intro-feature-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  flex: 1;
}

.intro-feature-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.intro-feature-head strong {
  color: var(--hk-gold-bright);
  font-size: 0.88rem;
  font-weight: 700;
  line-height: 1.2;
}

.intro-feature-tag {
  font-size: 0.66rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(255, 213, 107, 0.12);
  border: 1px solid rgba(255, 213, 107, 0.3);
  color: var(--hk-gold);
  white-space: nowrap;
  flex-shrink: 0;
}

.intro-feature-desc {
  margin: 0;
  color: var(--hk-text-muted);
  font-size: 0.79rem;
  line-height: 1.4;
}

@media (min-width: 680px) {
  .intro-pillars {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
}

@media (min-width: 1024px) {
  .intro-pillars {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 14px;
  }

  .intro-feature-card {
    flex-direction: column;
    gap: 10px;
    padding: 14px;
  }

  .intro-feature-copy {
    width: 100%;
  }
}

.intro-roster,
.intro-trait-box {
  margin-bottom: 0 !important;
}

.intro-roster-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 12px;
  padding: 14px;
}

.intro-base-classes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 10px;
  padding: 14px 14px 0;
}

.intro-base-class-pill {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 8px;
  background: rgba(0, 0, 0, 0.22);
  border: 1px solid rgba(212, 166, 74, 0.16);
  font-size: 12px;
  color: var(--hk-text-muted);
  line-height: 1.4;
}

.intro-base-class-pill strong {
  color: var(--hk-gold-bright);
  margin-right: 4px;
}

.intro-race-card {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  border-radius: 10px;
  background: rgba(0, 0, 0, 0.24);
  border: 1px solid rgba(212, 166, 74, 0.18);
}

.intro-race-art-wrap {
  position: relative;
  border-radius: 8px;
  overflow: hidden;
  aspect-ratio: 16 / 9;
  border: 1px solid rgba(212, 166, 74, 0.3);
}

.intro-race-art {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.intro-race-art-tag {
  position: absolute;
  right: 8px;
  bottom: 8px;
  padding: 2px 9px;
  border-radius: 999px;
  background: rgba(21, 16, 11, 0.84);
  border: 1px solid rgba(255, 213, 107, 0.55);
  color: var(--hk-gold-bright);
  font-size: 11px;
  font-weight: 700;
}

.intro-race-sprites {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}

.intro-sprite-tile {
  aspect-ratio: 1;
  border-radius: 8px;
  background-color: rgba(255, 240, 210, 0.08);
  border: 1px solid rgba(212, 166, 74, 0.22);
  background-repeat: no-repeat;
}

.intro-sprite-special {
  border-color: rgba(255, 213, 107, 0.55);
  background-color: rgba(212, 166, 74, 0.12);
}

.intro-race-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.intro-race-name {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--hk-gold-bright);
  font-size: 15px;
  font-weight: 700;
}

.intro-race-special {
  font-size: 12px;
  color: var(--hk-text);
}

.intro-race-desc {
  margin: 0;
  font-size: 12px;
  color: var(--hk-text-muted);
  line-height: 1.45;
}

.intro-traits {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.intro-visual-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
  gap: 12px;
  padding: 14px;
}

.intro-visual-card {
  border-radius: 10px;
  overflow: hidden;
  background: rgba(0, 0, 0, 0.26);
  border: 1px solid rgba(212, 166, 74, 0.2);
  display: flex;
  flex-direction: column;
}

.intro-visual-art-wrap {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
}

.intro-visual-art {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.intro-visual-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 35%, rgba(16, 12, 8, 0.88) 100%);
}

.intro-visual-badge {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 7px;
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--hk-gold-bright);
  font-size: 13px;
  font-weight: 700;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.9);
}

.intro-visual-desc {
  padding: 8px 10px;
  color: var(--hk-text-muted);
  font-size: 12px;
  line-height: 1.35;
}

.intro-mini-icon {
  width: 22px;
  height: 22px;
  object-fit: contain;
  flex-shrink: 0;
}

footer.intro-footer {
  position: relative;
  top: auto;
  left: auto;
  z-index: 1;
  overflow: visible;
  width: 100%;
  height: auto;
  margin-top: 8px;
  background: linear-gradient(180deg, #1d150e 0%, #140f0a 100%);
  border-top: 1px solid rgba(212, 166, 74, 0.35);
  transition: none;
}

footer.intro-footer > .intro-footer-inner {
  width: 100%;
  max-width: 1220px;
  min-height: 0;
  margin: 0 auto;
  padding: 26px 14px 22px;
  box-sizing: border-box;
  background: transparent none;
  box-shadow: none;
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.intro-footer-main {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.intro-footer-brand {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  max-width: 520px;
}

.intro-footer-logo {
  width: 188px;
  max-width: 100%;
  height: auto;
  aspect-ratio: 916 / 134;
  object-fit: contain;
  object-position: left center;
}

.intro-footer-desc {
  margin: 0;
  color: var(--hk-text-muted);
  font-size: 0.82rem;
  line-height: 1.45;
}

.intro-footer-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.intro-footer-bottom {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding-top: 14px;
  border-top: 1px solid rgba(212, 166, 74, 0.18);
}

.intro-footer-copy {
  color: var(--hk-text-muted);
  font-size: 0.76rem;
}

.intro-footer-links {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.intro-footer-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(212, 166, 74, 0.28);
  color: var(--hk-text);
  font-size: 0.74rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 140ms ease, background-color 140ms ease;
}

.intro-footer-btn:hover {
  border-color: var(--hk-gold-bright);
  background: rgba(212, 166, 74, 0.12);
}

.intro-footer-btn .v-icon {
  color: var(--hk-gold-bright) !important;
}

@media (max-width: 599px) {
  .intro-footer-actions {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .intro-footer-actions .intro-cta-primary,
  .intro-footer-actions .intro-cta-secondary {
    width: 100%;
    padding-inline: 10px;
    font-size: 12.5px;
    white-space: nowrap;
  }
}

@media (max-width: 350px) {
  .intro-footer-actions {
    grid-template-columns: 1fr;
  }
}
</style>
