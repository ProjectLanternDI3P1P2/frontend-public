<script setup lang="ts">
import HowToPlay from "~/features/rules/components/HowToPlay.vue";
import { ButtonSize } from "~/shared/ui/ui.types";

definePageMeta({ fullBleed: true });
usePageSeo(
  "How to play: controls, turn-based combat and co-op",
  "Learn to play Project Lantern: explore the dungeon, win turn-based fights, collect loot, beat four bosses and team up in online co-op for up to four players.",
);

const { gameUrl } = useRuntimeConfig().public;
</script>

<template>
  <div class="guide">
    <header class="layout-container guide__section">
      <h1>How to play Project Lantern</h1>
      <p>
        Project Lantern is a turn-based dungeon crawler. You explore a dungeon
        of forty rooms spread over four floors, fight monsters in turn-based
        combat, collect equipment and face a boss at the end of each floor. It
        runs in your browser, with nothing to install.
      </p>
    </header>

    <HowToPlay />

    <section class="layout-container guide__section">
      <h2>Turn-based combat</h2>
      <p>
        A fight starts when you touch a monster. On your turn, attack, use your
        class ability, defend, or drink a potion from your bag. You have one
        minute to decide; after that, your turn is passed.
      </p>
      <p>
        Each class fights in its own way:
        <NuxtLink to="/heroes">compare the warrior, the shaman and the mage</NuxtLink>.
      </p>

      <h2>Online co-op for up to four players</h2>
      <p>
        Open a lobby and share its invite code: up to four players enter the
        same dungeon, each with their own hero. Everyone walks freely, and the
        party fights together.
      </p>

      <h2>Dungeon codes</h2>
      <p>
        Dungeons are generated from a code. Type the code of a friend to replay
        the same rooms, corridors and chests, then compare your heroes on the
        <NuxtLink to="/leaderboard">leaderboard</NuxtLink>.
      </p>

      <p>
        Another question? Read the <NuxtLink to="/faq">FAQ</NuxtLink>.
      </p>
      <UiButton :to="gameUrl" external :size="ButtonSize.LG">Play now</UiButton>
    </section>
  </div>
</template>

<style scoped lang="scss">
.guide {
  padding-block: var(--space-7);

  &__section {
    display: grid;
    justify-items: start;
    gap: var(--space-4);

    p {
      max-inline-size: 65ch;
    }

    h2 {
      margin-block-start: var(--space-5);
    }
  }
}
</style>
