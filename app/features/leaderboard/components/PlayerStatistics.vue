<script setup lang="ts">
import { computed, onMounted, onScopeDispose, ref } from "vue";
import UiSelect from "~/shared/ui/UiSelect.vue";
import { useLeaderboardApi } from "../api/leaderboardApi";
import { describeLoadError } from "../composables/loadError";
import { LoadStatus, type PlayerHero } from "../types";
import HeroAchievements from "./HeroAchievements.vue";
import HeroStatisticsView from "./HeroStatisticsView.vue";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";

const api = useLeaderboardApi({ authenticated: true });
const heroes = ref<PlayerHero[]>([]);
const status = ref(LoadStatus.LOADING);
const errorMessage = ref("");
const selectedHeroId = ref("");
const controller = new AbortController();
const options = computed(() =>
  heroes.value.map(({ id, name }) => ({ value: id, label: name })),
);

async function load(): Promise<void> {
  status.value = LoadStatus.LOADING;
  try {
    const roster = await api.listPlayerHeroes(controller.signal);
    if (controller.signal.aborted) return;
    heroes.value = roster;
    selectedHeroId.value =
      roster.find(({ isSelected }) => isSelected)?.id ?? roster[0]?.id ?? "";
    status.value = roster.length ? LoadStatus.READY : LoadStatus.EMPTY;
  } catch (cause) {
    if (controller.signal.aborted) return;
    errorMessage.value = describeLoadError(cause);
    status.value = LoadStatus.ERROR;
  }
}

onMounted(load);
onScopeDispose(() => controller.abort());
</script>

<template>
  <div class="player-statistics">
    <LeaderboardLoadState
      :loading="status === LoadStatus.LOADING"
      loading-label="Loading your heroes…"
      :failed="status === LoadStatus.ERROR"
      :error="errorMessage"
      error-title="Your heroes could not be loaded"
      @retry="load"
    />
    <p v-if="status === LoadStatus.EMPTY">
      Create a hero in the game to see their statistics here.
    </p>
    <template v-else-if="status === LoadStatus.READY">
      <UiSelect
        id="statistics-hero"
        v-model="selectedHeroId"
        label="Hero"
        :options="options"
      />
      <HeroStatisticsView :key="selectedHeroId" :hero-id="selectedHeroId" />
      <HeroAchievements
        :key="`achievements-${selectedHeroId}`"
        :hero-id="selectedHeroId"
      />
    </template>
  </div>
</template>

<style scoped lang="scss">
.player-statistics {
  display: grid;
  gap: var(--space-4);

  .ui-select {
    max-inline-size: 24rem;
  }
}
</style>
