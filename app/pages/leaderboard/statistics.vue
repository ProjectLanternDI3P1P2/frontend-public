<script setup lang="ts">
import { useAuth } from "~/features/auth/composables/useAuth";
import PlayerStatistics from "~/features/leaderboard/components/PlayerStatistics.vue";

const { ready, user } = useAuth();

useSeoMeta({
  title: "My hero statistics · Project Lantern",
  robots: "noindex",
});
</script>

<template>
  <div class="statistics-page">
    <header class="statistics-page__heading">
      <NuxtLink to="/leaderboard">Back to leaderboard</NuxtLink>
      <h1>My hero statistics</h1>
    </header>

    <PlayerStatistics v-if="user" :key="user.id" />
    <p v-else-if="ready" class="statistics-page__status">
      Sign in to view your heroes, statistics and account achievements.
    </p>
    <output v-else class="statistics-page__status" aria-label="Session status">
      Checking your session…
    </output>
  </div>
</template>

<style scoped lang="scss">
.statistics-page {
  display: grid;
  gap: var(--space-5);

  &__heading {
    display: grid;
    justify-items: start;
    gap: var(--space-3);

    h1 {
      margin: 0;
    }
  }

  &__status {
    margin: 0;
    color: var(--color-text-muted);
  }
}
</style>
