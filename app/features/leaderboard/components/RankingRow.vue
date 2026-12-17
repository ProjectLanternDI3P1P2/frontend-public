<script setup lang="ts">
import { rankingProfilePath } from "../profileRules";
import { computed, useId } from "vue";
import UiBadge, { BadgeSize, BadgeTone } from "~/shared/ui/UiBadge.vue";
import {
  displayPlayerName,
  formatWinRate,
  HERO_CLASS_LABELS,
} from "../leaderboardRules";
import { formatCount } from "../statisticsRules";
import {
  RankingSort,
  type RankingPeriod,
  type PublicRankingEntry,
  type RankingEntry,
} from "../types";
import RankingRankBadge from "./RankingRankBadge.vue";
import RankingDateTime from "./RankingDateTime.vue";
import RankingRowDetail from "./RankingRowDetail.vue";
import RankingTrend from "./RankingTrend.vue";

const props = defineProps<{
  entry: PublicRankingEntry;
  personalEntry?: RankingEntry;
  expanded: boolean;
  metricColumns: string[];
  period: RankingPeriod;
  columnCount: number;
}>();
defineEmits<{ toggle: [] }>();

const detailId = useId();
const profileLink = computed(() =>
  rankingProfilePath(
    props.personalEntry ?? { profileRef: props.entry.profileRef },
  ),
);

function displayMetric(entry: PublicRankingEntry, key: string): string {
  switch (key) {
    case RankingSort.SCORE:
      return entry.score == null ? "—" : formatCount(entry.score);
    case RankingSort.LEVEL:
      return String(entry.level);
    case RankingSort.TOTAL_XP:
      return formatCount(entry.totalXp);
    case RankingSort.WIN_RATE:
      return entry.winRate == null ? "—" : formatWinRate(entry.winRate);
    case "runs":
      return entry.runs == null ? "—" : formatCount(entry.runs);
    default:
      return entry.sortValue == null ? "—" : formatCount(entry.sortValue);
  }
}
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
    <td>
      <NuxtLink
        v-if="profileLink"
        :to="profileLink"
        :aria-label="`${entry.playerName?.trim() || 'View profile'} · Player profile for ${entry.heroName}`"
      >
        {{ entry.playerName?.trim() || "View profile" }}
      </NuxtLink>
      <template v-else>{{ displayPlayerName(entry) }}</template>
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

    &[data-statistic="score"] {
      font-weight: var(--font-weight-bold);
    }
  }

  &__detail {
    background: var(--color-surface-base);
  }
}
</style>
