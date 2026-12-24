<script setup lang="ts">
import { onMounted, onScopeDispose, ref } from "vue";
import { useLeaderboardApi } from "../api/leaderboardApi";
import { STATISTICS_CATALOGUE } from "../statisticsCatalogue";
import { formatCount } from "../statisticsRules";
import type { HeroAchievementsResponse } from "../types";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";
import RankingDateTime from "./RankingDateTime.vue";

// PlayerStatistics mounts a fresh instance for each selected hero and account.
const props = defineProps<{ heroId: string }>();
const api = useLeaderboardApi({ authenticated: true });
const result = ref<HeroAchievementsResponse>();
const failed = ref(false);
const controller = new AbortController();
const statistics = new Map(
  STATISTICS_CATALOGUE.map(({ key, label }) => [key, label]),
);
statistics.set("total-xp", "Total XP");
statistics.set("level", "Level");
statistics.set("bosses_killed", "Bosses killed");
statistics.set("secondary_bosses_killed", "Secondary bosses killed");
const rate = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 2,
});

async function load() {
  failed.value = false;
  try {
    const response = await api.getHeroAchievements(
      props.heroId,
      controller.signal,
    );
    if (!controller.signal.aborted) result.value = response;
  } catch {
    if (!controller.signal.aborted) failed.value = true;
  }
}

onMounted(load);
onScopeDispose(() => controller.abort());
</script>

<template>
  <section class="achievements" aria-labelledby="achievement-title">
    <h2 id="achievement-title">Achievements</h2>
    <LeaderboardLoadState
      :loading="!failed && !result"
      loading-label="Loading achievements…"
      :failed="failed"
      error="Your achievements are unavailable right now. Please try again."
      error-title="Achievements could not be loaded"
      @retry="load"
    />
    <template v-if="result">
      <p v-if="result.asOf" class="achievements__date">
        Progress as of <RankingDateTime :value="result.asOf" />
      </p>
      <p v-if="!result.items.length">
        No achievements are available for this hero yet.
      </p>
      <ul v-else class="achievements__list">
        <li
          v-for="item in result.items"
          :key="`${item.achievementId}-${item.version}`"
          :class="{ achievements__earned: item.grantedAt }"
        >
          <h3>{{ item.label }}</h3>
          <p>
            {{ statistics.get(item.statKey) ?? "Target" }} · Reach
            {{ formatCount(item.target) }}
            <span v-if="item.retired">· Retired</span>
          </p>
          <p v-if="item.grantedAt" class="achievements__grant">
            Unlocked <RankingDateTime :value="item.grantedAt" />
          </p>
          <template v-else-if="!item.retired">
            <template v-if="item.value !== null">
              <p>
                Progress {{ formatCount(item.value) }} /
                {{ formatCount(item.target) }}
              </p>
              <progress
                v-if="item.target > 0"
                :aria-label="item.label"
                :value="Math.min(item.value, item.target)"
                :max="item.target"
              />
            </template>
            <p v-else>Progress unavailable</p>
          </template>
          <p v-if="!item.complete" class="achievements__coverage">
            Partial data coverage
          </p>
          <p v-if="item.unlockRate !== null" class="achievements__rate">
            Unlocked by {{ rate.format(item.unlockRate) }} of heroes
          </p>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped lang="scss">
.achievements {
  h2,
  h3,
  p {
    margin: 0;
  }
  &__date,
  &__rate {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
  &__list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
    gap: var(--space-4);
    padding: 0;
    margin: var(--space-3) 0 0;
    li {
      display: grid;
      gap: var(--space-2);
      align-content: start;
      padding: var(--space-4);
      background: var(--color-surface-raised);
      box-shadow: var(--frame-subtle);
      overflow-wrap: anywhere;
      &::marker {
        font-size: 0;
      }
      &.achievements__earned {
        box-shadow: var(--frame-accent);
      }
    }
  }
  progress {
    width: 100%;
    accent-color: var(--color-accent);
  }
  &__grant,
  &__coverage {
    color: var(--color-text-highlight);
  }
}
</style>
