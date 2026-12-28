<script setup lang="ts">
import { computed } from "vue";
import { useAuth } from "~/features/auth/composables/useAuth";
import LeaderboardView from "~/features/leaderboard/components/LeaderboardView.vue";
import { useRankingQuery } from "~/features/leaderboard/composables/useRankingQuery";

const query = useRankingQuery();
const { isAuthenticated, user } = useAuth();
const playerId = computed(() =>
  isAuthenticated.value ? (user.value?.id ?? null) : null,
);

usePageSeo(
  "Hero leaderboard and rankings",
  "See the best heroes of Project Lantern: rankings by score, level and win rate, by class and by season, with the public profile of each player.",
);
</script>

<template>
  <LeaderboardView v-model:query="query" :player-id="playerId" />
</template>
