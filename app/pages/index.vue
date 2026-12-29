<script setup lang="ts">
/**
 * The landing page, statically generated (ADR-FE-003 default): its content changes with a
 * release. It shows the game rather than describing it, and every road leads to "Play".
 */
import HowToPlay from "~/features/rules/components/HowToPlay.vue";
import HeroClasses from "~/features/universe/components/HeroClasses.vue";
import LanternRoom from "~/features/universe/components/LanternRoom.vue";
import { ButtonSize, ButtonVariant } from "~/shared/ui/ui.types";

definePageMeta({ fullBleed: true });
useSeoMeta({
  title: "A turn-based dungeon crawler in your browser",
  description:
    "Choose a warrior, a shaman or a mage, light forty rooms one by one and beat the boss of each floor. Project Lantern plays in your browser.",
});

const { gameUrl } = useRuntimeConfig().public;
const enterGame = () => navigateTo(gameUrl, { external: true });
</script>

<template>
  <div class="landing">
    <section class="landing__entrance" aria-labelledby="landing-title">
      <LanternRoom class="landing__room" @enter="enterGame" />
      <div class="layout-container landing__pitch">
        <h1 id="landing-title">Forty rooms in the dark. Bring a light.</h1>
        <p>
          Project Lantern is a turn-based dungeon crawler that plays in your
          browser. Choose a hero and gear up at Camp, then explore the dungeon
          solo or with friends and beat the boss that guards each floor.
        </p>
        <div class="landing__actions">
          <UiButton :to="gameUrl" external :size="ButtonSize.LG">
            Play now
          </UiButton>
          <UiButton
            to="#how-to-play"
            :size="ButtonSize.LG"
            :variant="ButtonVariant.GHOST"
          >
            How it plays
          </UiButton>
        </div>
      </div>
    </section>

    <HeroClasses />
    <HowToPlay />

    <section class="landing__after">
      <div class="layout-container landing__after-grid">
        <div>
          <h2>Dare a friend to the same dungeon</h2>
          <p class="landing__seed">
            <span class="visually-hidden">Example of a dungeon code:</span>
            0KX4-M2T9-QZ7PA
          </p>
          <p>
            Share a dungeon code and choose <strong>Replay a dungeon</strong>
            at Camp to explore the same rooms, corridors and chests.
          </p>
          <p>
            To play in a friend's party, choose <strong>Join a lobby</strong>
            at Camp and enter their invite code.
          </p>
        </div>
        <div>
          <h2>Then settle it on the leaderboard</h2>
          <p>
            Heroes are ranked by score, level, win rate and more, by class and
            by season. No account needed to look.
          </p>
          <UiButton to="/leaderboard" :variant="ButtonVariant.SECONDARY">
            See the rankings
          </UiButton>
        </div>
      </div>
    </section>

    <section class="landing__gate" aria-labelledby="landing-gate-title">
      <span class="landing__arch" aria-hidden="true" />
      <h2 id="landing-gate-title">Your adventure starts at Camp</h2>
      <UiButton :to="gameUrl" external :size="ButtonSize.LG">
        Play
      </UiButton>
    </section>
  </div>
</template>

<style scoped lang="scss">
.landing {
  &__entrance {
    position: relative;
    display: flex;
    flex-direction: column-reverse;

    @include bp.from("lg") {
      display: grid;
      align-items: center;
      block-size: clamp(34rem, calc(100svh - 4.2rem), 60rem);
    }
  }

  &__room {
    block-size: 24rem;

    @include bp.from("lg") {
      position: absolute;
      inset: 0;
      block-size: auto;
    }
  }

  // Over the unlit half of the room; clicks go through to it.
  &__pitch {
    display: grid;
    justify-items: start;
    gap: var(--space-5);
    padding-block: var(--space-7) var(--space-6);

    @include bp.from("lg") {
      position: relative;
      pointer-events: none;

      > * {
        max-inline-size: min(33rem, 36vw);
      }

      a {
        pointer-events: auto;
      }
    }

    h1 {
      font-size: var(--font-size-3xl);
      line-height: 0.86;
    }

    p {
      max-inline-size: 44ch;
      font-size: 1.1875rem;
    }
  }

  &__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
  }

  &__after {
    padding-block: var(--space-8);
    background-color: var(--color-surface-raised);
  }

  &__after-grid {
    display: grid;
    gap: var(--space-7);

    @include bp.from("md") {
      grid-template-columns: 1.2fr 1fr;
      gap: var(--space-8);
    }

    > div {
      display: grid;
      align-content: start;
      justify-items: start;
      gap: var(--space-4);
    }

    p:not(.landing__seed) {
      max-inline-size: 46ch;
      color: var(--color-text-muted);
    }
  }

  // Carved in a slab of the dungeon's floor.
  &__seed {
    margin: var(--pixel);
    padding: var(--space-4) var(--space-5);
    background: url("~/assets/dungeon/floor.png") 0 0 / 256px;
    box-shadow: var(--frame-strong);
    color: var(--color-surface-sunken);
    font-family: var(--font-family-display);
    font-size: clamp(1.5rem, 1rem + 2.4vw, 2.625rem);
    font-weight: var(--font-weight-bold);
    line-height: 1;
    image-rendering: pixelated;
    white-space: nowrap;
  }

  &__gate {
    display: grid;
    justify-items: center;
    gap: var(--space-5);
    padding-block-end: var(--space-8);
    background:
      linear-gradient(rgb(16 13 20 / 35%), rgb(16 13 20 / 35%)) 0 0 / 100% 320px
        no-repeat,
      url("~/assets/dungeon/wall.png") 50% 0 / 480px 160px repeat-x,
      url("~/assets/dungeon/wall.png") 50% 160px / 480px 160px repeat-x;
    image-rendering: pixelated;
    text-align: center;

    h2 {
      font-size: var(--font-size-2xl);
    }
  }

  // The last frame of the portcullis: raised.
  &__arch {
    inline-size: 320px;
    block-size: 320px;
    background: url("~/assets/dungeon/objects.png") -1280px 0 / 1600px 2400px;
    image-rendering: pixelated;
  }
}
</style>
