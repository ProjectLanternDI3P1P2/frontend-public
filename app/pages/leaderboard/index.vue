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

useSeoMeta({
  title: "Hero leaderboard · Project Lantern",
  description:
    "See the highest-ranked Project Lantern heroes and compare their scores and statistics.",
});
</script>

<template>
  <LeaderboardView v-model:query="query" :player-id="playerId" />
</template>
