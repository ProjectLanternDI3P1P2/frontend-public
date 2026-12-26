<script setup lang="ts">
import { useId } from "vue";
import UiBadge, { BadgeSize, BadgeTone } from "~/shared/ui/UiBadge.vue";
import { HERO_CLASS_LABELS } from "../leaderboardRules";
import { displayMetric } from "../rankingViewRules";
import {
  RankingSort,
  type RankingPeriod,
  type PublicRankingEntry,
  type RankingEntry,
} from "../types";
import RankingHeroSprite from "./RankingHeroSprite.vue";
import RankingRankBadge from "./RankingRankBadge.vue";
import PlayerName from "./PlayerName.vue";
import RankingDateTime from "./RankingDateTime.vue";
import RankingRowDetail from "./RankingRowDetail.vue";
import RankingTrend from "./RankingTrend.vue";

defineProps<{
  entry: PublicRankingEntry;
  personalEntry?: RankingEntry;
  expanded: boolean;
  metricColumns: string[];
  period: RankingPeriod;
  columnCount: number;
}>();
defineEmits<{ toggle: [] }>();

const detailId = useId();
</script>

<template>
  <tr
    class="ranking-row"
    :class="{ 'ranking-row--mine': personalEntry?.playerId === 'me' }"
  >
    <td>
      <span class="ranking-row__rank">
        <RankingRankBadge :rank="entry.rank" />
        <RankingTrend
          :delta="entry.rankDelta"
          :is-new="entry.isNew"
          :period="period"
        />
      </span>
    </td>
    <th scope="row">
      <div class="ranking-row__hero">
        <RankingHeroSprite
          :class-code="entry.heroClass"
          :visual="entry.visual"
        />
        <button
          v-if="personalEntry"
          type="button"
          class="ranking-row__detail-toggle"
          :data-hero-id="entry.heroId"
          :aria-expanded="expanded"
          :aria-controls="expanded ? detailId : undefined"
          @click="$emit('toggle')"
        >
          {{ entry.heroName }}
        </button>
        <template v-else>{{ entry.heroName }}</template>
        <UiBadge
          v-if="personalEntry?.playerId === 'me'"
          :tone="BadgeTone.SUCCESS"
          :size="BadgeSize.SM"
        >
          You
        </UiBadge>
      </div>
    </th>
    <td>
      <PlayerName :entry="entry" :personal-entry="personalEntry" />
    </td>
    <td>{{ HERO_CLASS_LABELS[entry.heroClass] ?? entry.heroClass }}</td>
    <td
      v-for="column in metricColumns"
      :key="column"
      :data-statistic="column"
      class="ranking-row__number"
    >
      <RankingDateTime
        v-if="column === RankingSort.LAST_ACTIVITY"
        :value="entry.lastActivityAt"
        fallback="No activity"
      />
      <template v-else>{{ displayMetric(entry, column) }}</template>
    </td>
  </tr>
  <tr
    v-if="expanded && personalEntry"
    :id="detailId"
    class="ranking-row__detail"
  >
    <td :colspan="columnCount">
      <RankingRowDetail :period="period" :entry="personalEntry" />
    </td>
  </tr>
</template>

<style scoped lang="scss">
.ranking-row {
  &--mine {
    background: var(--color-surface-overlay);
  }

  &__rank {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    white-space: nowrap;
  }

  &__hero {
    display: flex;
    align-items: center;
    gap: var(--space-1);
  }

  &__detail-toggle {
    min-block-size: 2rem;
    border: 0;
    background: transparent;
    color: inherit;
    padding: 0;
    font: inherit;
    text-align: start;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
  }

  &__number {
    text-align: end;
    font-variant-numeric: tabular-nums;

    &[data-statistic="score"] {
      font-weight: var(--font-weight-bold);
    }
  }

  &__detail {
    background: var(--color-surface-base);
  }
}
</style>
