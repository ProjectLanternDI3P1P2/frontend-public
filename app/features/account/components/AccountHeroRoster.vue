<script setup lang="ts">
import LeaderboardLoadState from "~/features/leaderboard/components/LeaderboardLoadState.vue";
import { LoadStatus } from "~/features/leaderboard/types";
import { useAccountHeroes } from "../composables/useAccountHeroes";

const { heroId, defaultHeroId, heroOptions, status, errorMessage, initialRoster, load } = useAccountHeroes();
</script>

<template>
  <LeaderboardLoadState
    :loading="status === LoadStatus.LOADING"
    loading-label="Loading your heroes…"
    :failed="status === LoadStatus.ERROR"
    :error="errorMessage"
    error-title="Your heroes could not be loaded"
    @retry="load"
  />
  <slot
    :hero-id="heroId"
    :default-hero-id="defaultHeroId"
    :hero-options="heroOptions"
    :initial-roster="initialRoster"
    :empty="status === LoadStatus.EMPTY"
    :select-hero="(id: string) => heroId = id"
  />
</template>
