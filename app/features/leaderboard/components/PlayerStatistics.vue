<script setup lang="ts">
import { computed, onBeforeMount, onScopeDispose, ref, shallowRef } from "vue";
import UiSelect from "~/shared/ui/UiSelect.vue";
import { useLeaderboardApi } from "../api/leaderboardApi";
import { describeLoadError } from "../composables/loadError";
import { LoadStatus, type PlayerHero } from "../types";
import AchievementJournal from "./AchievementJournal.vue";
import HeroStatisticsExplorer from "./HeroStatisticsExplorer.vue";
import HeroStatisticsView from "./HeroStatisticsView.vue";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";

const achievementsFirst = ref(false);
const sections = computed(() => achievementsFirst.value
  ? ["achievements", "statistics"]
  : ["statistics", "achievements"],
);
const api = useLeaderboardApi({ authenticated: true });
const heroes = ref<PlayerHero[]>([]);
const status = ref(LoadStatus.LOADING);
const errorMessage = ref("");
const selectedHeroId = ref("");
const controller = new AbortController();
const options = computed(() =>
  heroes.value.map(({ id, name }) => ({ value: id, label: name })),
);

async function load(): Promise<boolean> {
  status.value = LoadStatus.LOADING;
  try {
    const roster = await api.listPlayerHeroes(controller.signal);
    if (controller.signal.aborted) return false;
    // Nuxt restores the full URL after hydration. Read it when the roster
    // arrives so later in-page anchor clicks do not reorder the panels.
    const { searchParams, hash } = new URL(window.location.href);
    achievementsFirst.value =
      searchParams.get("section") === "achievements" || hash === "#achievement-title";
    heroes.value = roster;
    selectedHeroId.value =
      roster.find(({ isSelected }) => isSelected)?.id ?? roster[0]?.id ?? "";
    status.value = roster.length ? LoadStatus.READY : LoadStatus.EMPTY;
    return true;
  } catch (cause) {
    if (controller.signal.aborted) return false;
    errorMessage.value = describeLoadError(cause);
    status.value = LoadStatus.ERROR;
    return false;
  }
}

// Listing heroes also creates the Player profile on the first visit.
const initialRoster = shallowRef<Promise<boolean>>();
onBeforeMount(() => { initialRoster.value = load(); });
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
    <div v-else-if="status === LoadStatus.READY" class="player-statistics__toolbar">
      <UiSelect
        id="statistics-hero"
        v-model="selectedHeroId"
        label="Hero"
        :options="options"
      />
      <nav aria-label="Hero sections">
        <a href="#statistics-explorer">All statistics</a>
        <a href="#achievement-title">Achievements</a>
      </nav>
    </div>
    <template v-for="section in sections" :key="section">
      <AchievementJournal
        v-if="section === 'achievements'"
        :hero-id="selectedHeroId"
        :initial-roster="initialRoster"
      />
      <template v-else-if="selectedHeroId">
        <HeroStatisticsView :key="selectedHeroId" :hero-id="selectedHeroId" />
        <HeroStatisticsExplorer
          :key="`explorer-${selectedHeroId}`"
          :hero-id="selectedHeroId"
        />
      </template>
    </template>
  </div>
</template>

<style scoped lang="scss">
.player-statistics {
  // Leave space for the sticky site header, including its wrapped mobile layout.
  --hero-anchor-offset: calc(var(--space-9) + var(--space-7));
  @include bp.from("lg") {
    --hero-anchor-offset: calc(var(--space-8) + var(--space-4));
  }

  display: grid;
  gap: var(--space-4);

  min-inline-size: 0;
  &__toolbar, nav {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: var(--space-4);
  }
  nav {
    padding-block: var(--space-2);
  }
  .ui-select {
    flex: 1 1 16rem;
    min-inline-size: 0;
    max-inline-size: 24rem;
  }
}
</style>
