<script setup lang="ts">
import HeroClasses from "~/features/universe/components/HeroClasses.vue";
import { ButtonSize } from "~/shared/ui/ui.types";

definePageMeta({ fullBleed: true });
usePageSeo(
  "Hero classes: warrior, shaman and mage",
  "Compare the three hero classes of Project Lantern, a turn-based browser RPG: the sturdy warrior, the supportive shaman and the powerful but fragile mage.",
);

const { gameUrl } = useRuntimeConfig().public;
</script>

<template>
  <div class="heroes">
    <header class="layout-container heroes__section">
      <h1>Hero classes</h1>
      <p>
        Every run of Project Lantern starts with a hero. The class sets the health you
        start with and the first ability you bring into turn-based combat.
      </p>
    </header>

    <HeroClasses />

    <section class="layout-container heroes__section">
      <h2>Which class should you choose?</h2>
      <p>
        The <strong>warrior</strong> has the most health, which forgives mistakes: a
        good first hero, and the one who takes the hits in a party.
      </p>
      <p>
        The <strong>shaman</strong> sits in the middle, tougher than the mage, and
        supports the party with totems.
      </p>
      <p>
        The <strong>mage</strong> has the strongest first ability and the least health:
        hit hard and end fights quickly.
      </p>

      <h2>Equipment and progress</h2>
      <p>
        Each level after the first grants two attribute points. Reassign them at camp to
        try a new build. Strength powers axes, agility powers bows and intelligence
        powers wands and spells. Endurance raises your health and helps you block.
      </p>
      <p>
        Equipment ranges from common to legendary. Try a shortbow with a shield or use
        both hands for a longbow. Your hero keeps the gear for the next run.
      </p>
      <p>
        See <NuxtLink to="/how-to-play">how to play</NuxtLink>, or find the strongest
        heroes on the <NuxtLink to="/leaderboard">leaderboard</NuxtLink>.
      </p>
      <UiButton :to="gameUrl" external :size="ButtonSize.LG">
        Create your hero
      </UiButton>
    </section>
  </div>
</template>

<style scoped lang="scss">
.heroes {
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
