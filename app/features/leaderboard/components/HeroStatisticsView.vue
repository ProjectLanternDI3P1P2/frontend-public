<script setup lang="ts">
import { computed } from "vue";
import { useHeroStatistics } from "../composables/useHeroStatistics";
import { LoadStatus } from "../types";
import ConsolidationStatus from "./ConsolidationStatus.vue";
import HeroStatisticsGroups from "./HeroStatisticsGroups.vue";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";

const props = defineProps<{ heroId: string }>();
const { status, groups, consolidation, isDemo, errorMessage, retry } =
  useHeroStatistics("me", () => props.heroId);

const profileCounters = new Set([
  "lobbies_joined",
  "games_completed",
  "dungeons_started",
  "dungeons_completed",
]);

const recordedGroups = computed(() =>
  groups.value
    .map((group) => ({
      ...group,
      statistics: group.statistics.filter(
        ({ key, value, reportedZero }) =>
          value !== 0 || (reportedZero && profileCounters.has(key)),
      ),
    }))
    .filter(({ statistics }) => statistics.length),
);
</script>

<template>
  <LeaderboardLoadState
    :loading="status === LoadStatus.LOADING"
    loading-label="Loading statistics…"
    :failed="status === LoadStatus.ERROR"
    :error="errorMessage"
    error-title="Statistics could not be loaded"
    @retry="retry"
  />
  <template v-if="status === LoadStatus.READY">
    <ConsolidationStatus v-if="consolidation" :consolidation="consolidation" />
    <output v-if="errorMessage" aria-label="Statistics refresh status">
      Refresh failed. Showing the last available statistics.
    </output>
    <p v-if="isDemo">These statistics come from demonstration data.</p>
    <HeroStatisticsGroups
      v-if="recordedGroups.length"
      :groups="recordedGroups"
    />
    <p v-else>No activity recorded for this hero yet.</p>
  </template>
</template>
