<script setup lang="ts">
import { computed } from "vue";
import { podiumMedal } from "../leaderboardRules";
import { medalLabel } from "../rankingViewRules";

const props = defineProps<{ rank: number }>();

const medal = computed(() => podiumMedal(props.rank));
const label = computed(() => medalLabel(props.rank));
</script>

<template>
  <span
    class="ranking-rank"
    :class="
      medal ? ['ranking-rank--medal', 'ranking-rank--' + medal] : undefined
    "
    :title="label ?? undefined"
  >
    {{ rank }}
    <span v-if="label" class="visually-hidden">{{ label }}</span>
  </span>
</template>

<style scoped lang="scss">
.ranking-rank {
  display: inline-grid;
  place-items: center;
  min-inline-size: 1.75rem;
  block-size: 1.75rem;
  font-family: var(--font-family-mono);
  font-variant-numeric: tabular-nums;

  &--medal {
    border: 1px solid var(--color-border-strong);
    border-radius: var(--radius-pill);
    color: var(--color-text-inverse);
    font-weight: var(--font-weight-bold);
  }

  &--gold {
    background-color: var(--color-rarity-rare);
  }

  &--silver {
    background-color: var(--color-rarity-common);
  }

  &--bronze {
    background-color: var(--color-rarity-legendary);
  }
}
</style>
