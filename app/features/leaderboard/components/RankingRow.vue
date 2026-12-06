<script setup lang="ts">
import { useId } from "vue";
import UiBadge, { BadgeSize, BadgeTone } from "~/shared/ui/UiBadge.vue";
import {
  displayPlayerName,
  formatWinRate,
  HERO_CLASS_LABELS,
} from "../leaderboardRules";
import { formatDateTime } from "../rankingViewRules";
import { formatCount } from "../statisticsRules";
import {
  RankingSort,
  type PublicRankingEntry,
  type RankingEntry,
} from "../types";
import RankingRankBadge from "./RankingRankBadge.vue";
import RankingRowDetail from "./RankingRowDetail.vue";
import RankingTrend from "./RankingTrend.vue";

defineProps<{
  entry: PublicRankingEntry;
  personalEntry?: RankingEntry;
  expanded: boolean;
  sort: RankingSort;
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
        <RankingTrend :delta="entry.rankDelta" />
      </span>
    </td>
    <th scope="row">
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
    </th>
    <td>{{ displayPlayerName(entry) }}</td>
    <td>{{ HERO_CLASS_LABELS[entry.heroClass] ?? entry.heroClass }}</td>
    <template v-if="sort === RankingSort.WIN_RATE">
      <td class="ranking-row__number">
        {{ entry.winRate == null ? "—" : formatWinRate(entry.winRate) }}
      </td>
      <td class="ranking-row__number">
        {{ entry.runs == null ? "—" : formatCount(entry.runs) }}
      </td>
    </template>
    <td
      v-else-if="sort === RankingSort.LAST_ACTIVITY"
      class="ranking-row__number"
    >
      <time v-if="entry.lastActivityAt" :datetime="entry.lastActivityAt">
        {{ formatDateTime(entry.lastActivityAt) }}
      </time>
      <span v-else>No activity</span>
    </td>
    <template v-else>
      <td class="ranking-row__number">{{ entry.level }}</td>
      <td class="ranking-row__number">
        {{ formatCount(entry.totalXp) }}
        <UiBadge
          v-if="personalEntry?.isPending"
          :tone="BadgeTone.ARCANE"
          :size="BadgeSize.SM"
        >
          XP pending
        </UiBadge>
      </td>
    </template>
  </tr>
  <tr
    v-if="expanded && personalEntry"
    :id="detailId"
    class="ranking-row__detail"
  >
    <td :colspan="columnCount"><RankingRowDetail :entry="personalEntry" /></td>
  </tr>
</template>

<style scoped lang="scss">
.ranking-row {
  &--mine {
    background: var(--color-surface-overlay);
    box-shadow: inset 3px 0 var(--color-accent);
  }

  &__rank {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    white-space: nowrap;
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

  th .ui-badge {
    margin-inline-start: var(--space-2);
  }

  &__number {
    text-align: end;
    font-variant-numeric: tabular-nums;
  }

  &__detail {
    background: var(--color-surface-base);
  }
}
</style>
