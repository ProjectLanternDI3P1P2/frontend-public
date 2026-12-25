<script setup lang="ts">
import { useHeroStatistics } from "../composables/useHeroStatistics";
import { LoadStatus } from "../types";
import ConsolidationStatus from "./ConsolidationStatus.vue";
import HeroStatisticsGroups from "./HeroStatisticsGroups.vue";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";

const props = defineProps<{ heroId: string }>();
const { status, groups, consolidation, isDemo, errorMessage, retry } =
  useHeroStatistics("me", () => props.heroId);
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
      v-if="groups.length"
      :groups="groups"
    />
    <p v-else>No statistics available for this hero yet.</p>
  </template>
</template>
