<script setup lang="ts">
/**
 * A run from top to bottom, for someone who has never played. The pictures are captures
 * of the game client: take them again when its screens change (`README.md`).
 */
import bossUrl from "~/assets/screens/boss.webp";
import chestUrl from "~/assets/screens/chest.webp";
import exploreUrl from "~/assets/screens/explore.webp";
import fightUrl from "~/assets/screens/fight.webp";

const STAGES = [
  {
    title: "Find your way",
    text: "Walk with the arrow keys, WASD, ZQSD or the on-screen pad. A room stays dark until you step into it, and the map fills in behind you.",
    image: exploreUrl,
    alt: "A hero with a sword and a shield stands in a torch-lit room of the dungeon.",
  },
  {
    title: "Choose your fights",
    text: "Monsters move when you move. Touch one and the fight starts, turn by turn: attack, cast, defend, or dig a potion out of the bag before the timer runs out.",
    image: fightUrl,
    alt: "A turn-based fight: the hero on the left, monsters on the right, commands on a parchment below.",
  },
  {
    title: "Open every chest",
    text: "Chests hold gear from common to mythic. Equip it from the inventory and your hero keeps it for the next run.",
    image: chestUrl,
    alt: "The equipment found in an opened dungeon chest.",
  },
  {
    title: "Beat the boss, go deeper",
    text: "Each of the four floors ends with a boss in front of a gate. Win and the gate rises. Lose and the run is over.",
    image: bossUrl,
    alt: "A turn-based boss fight: the boss is far bigger than the hero.",
  },
];
</script>

<template>
  <section id="how-to-play" class="how-to-play" aria-labelledby="how-title">
    <div class="layout-container">
      <h2 id="how-title" class="how-to-play__title">Explore, fight, loot: four floors down</h2>
      <ol class="how-to-play__stages">
        <li
          v-for="stage in STAGES"
          :key="stage.title"
          class="how-to-play__stage"
        >
          <img
            :src="stage.image"
            :alt="stage.alt"
            width="960"
            height="600"
            loading="lazy"
          />
          <div class="how-to-play__copy">
            <h3>{{ stage.title }}</h3>
            <p>{{ stage.text }}</p>
          </div>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped lang="scss">
.how-to-play {
  padding-block: var(--space-9) var(--space-8);
  scroll-margin-block-start: 4rem;

  &__title {
    margin-block-end: var(--space-7);
    font-size: var(--font-size-2xl);
  }

  // The ladder of the dungeon links the floors.
  &__stages {
    // Not `none`: Safari would stop announcing the list.
    list-style-type: "";
    margin: 0;
    padding: 0;
    display: grid;
    gap: var(--space-7);

    @include bp.from("md") {
      gap: var(--space-8);
      background: url("~/assets/dungeon/ladder.png") 50% 0 / 60px 21px repeat-y;
      image-rendering: pixelated;
    }
  }

  &__stage {
    display: grid;
    gap: var(--space-4);

    @include bp.from("md") {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: center;
      gap: 8rem;

      &:nth-child(even) > img {
        order: 1;
      }

      &:nth-child(even) > .how-to-play__copy {
        justify-self: end;
      }
    }

    img {
      inline-size: 100%;
      block-size: auto;
      background-color: var(--color-surface-sunken);
      box-shadow: var(--frame-strong);
    }
  }

  &__copy {
    display: grid;
    gap: var(--space-3);
    max-inline-size: 26rem;

    h3 {
      font-size: var(--font-size-xl);
    }

    p {
      color: var(--color-text-muted);
    }
  }
}
</style>
