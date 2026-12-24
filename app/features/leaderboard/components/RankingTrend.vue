<script setup lang="ts">
import { computed } from "vue";
import { formatRankDelta, RankDeltaDirection } from "../leaderboardRules";
import { trendAccessibleName } from "../rankingViewRules";
import { RankingPeriod } from "../types";

const props = defineProps<{
  delta: number | null;
  isNew?: boolean;
  period: RankingPeriod;
}>();

const reference: Record<RankingPeriod, string> = {
  [RankingPeriod.ALL_TIME]: "the previous all-time publication",
  [RankingPeriod.WEEK]: "the previous publication for this week",
  [RankingPeriod.SEASON]: "the previous publication for this season",
};
const trend = computed(() => formatRankDelta(props.delta, props.isNew));
const name = computed(() => {
  const description = trendAccessibleName(props.delta, props.isNew);
  return trend.value.direction === RankDeltaDirection.UNAVAILABLE
    ? description
    : `${description} compared with ${reference[props.period]}`;
});
</script>

<template>
  <span
    class="ranking-trend"
    :class="'ranking-trend--' + trend.direction"
    aria-hidden="true"
    :title="name"
    >{{ trend.label }}</span
  >
  <span class="visually-hidden">{{ name }}</span>
</template>

<style scoped lang="scss">
.ranking-trend {
  font-family: var(--font-family-mono);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;

  &--up {
    color: var(--color-success);
  }

  &--down {
    color: var(--color-danger);
  }

  &--stable,
  &--unavailable {
    color: var(--color-text-muted);
  }

  &--new {
    color: var(--color-text-highlight);
    font-weight: var(--font-weight-bold);
  }
}
</style>
