<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { GatewayError } from "~/shared/utils/gateway";
import {
  achievementConditions,
  achievementSummary,
  achievementTitle,
  validRate,
} from "../achievementRules";
import { useHeroPanelRefresh, REQUEST_TIMEOUT_MS } from "../composables/useHeroPanelRefresh";
import { useLeaderboardApi } from "../api/leaderboardApi";
import { formatCount } from "../statisticsRules";
import type { HeroAchievementsResponse } from "../types";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";
import RankingDateTime from "./RankingDateTime.vue";

// PlayerStatistics mounts a fresh instance for each selected hero and account.
const props = defineProps<{ heroId: string }>();
const api = useLeaderboardApi({ authenticated: true });
const result = ref<HeroAchievementsResponse>();
const failed = ref(false);
const summary = computed(() => achievementSummary(result.value?.items ?? []));
let controller: AbortController | null = null;
let loading = false;
const rate = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 2,
});

async function load() {
  controller?.abort();
  const current = new AbortController();
  controller = current;
  const timeout = setTimeout(() => current.abort(), REQUEST_TIMEOUT_MS);
  failed.value = false;
  loading = true;
  try {
    const response = await api.getHeroAchievements(props.heroId, current.signal);
    if (controller === current) result.value = response;
  } catch (error) {
    if (controller !== current) return;
    if (!(error instanceof GatewayError && error.isOutcomeUncertain)) {
      result.value = undefined;
    }
    failed.value = true;
  } finally {
    clearTimeout(timeout);
    if (controller === current) loading = false;
  }
}

function cancel() {
  controller?.abort();
  controller = null;
}

watch(() => props.heroId, () => {
  result.value = undefined;
  void load();
});
useHeroPanelRefresh(load, () => !loading && !!result.value, cancel);
</script>

<template>
  <section class="achievements" aria-labelledby="achievement-title">
    <h2 id="achievement-title">Achievements</h2>
    <LeaderboardLoadState
      :loading="!failed && !result"
      loading-label="Loading achievements…"
      :failed="failed && !result"
      error="Your achievements are unavailable right now. Please try again."
      error-title="Achievements could not be loaded"
      @retry="load"
    />
    <template v-if="result">
      <output v-if="failed" aria-label="Achievements refresh status">
        Refresh failed. Showing the last available achievements.
      </output>
      <p v-if="result.asOf" class="achievements__date">
        Progress as of <RankingDateTime :value="result.asOf" />
      </p>
      <div v-if="result.items.length" class="achievements__summary">
        <p v-if="summary.active">
          <strong>{{ summary.unlocked }} of {{ summary.active }} active achievements unlocked</strong>
          · {{ rate.format(summary.unlocked / summary.active) }} complete
          · {{ summary.remaining }} remaining
        </p>
        <p v-if="summary.retired">Retired achievements unlocked · {{ summary.retired }}</p>
        <p v-if="summary.latest">
          Latest unlock · {{ achievementTitle(summary.latest) }}
          · <RankingDateTime :value="summary.latest.grantedAt" />
        </p>
        <p v-if="summary.rarest && summary.rarest.unlockRate != null">
          Rarest active unlock with a published rate · {{ achievementTitle(summary.rarest) }}
          ({{ rate.format(summary.rarest.unlockRate) }})
        </p>
      </div>
      <p v-if="!result.items.length">
        No achievements are available for this hero yet.
      </p>
      <ul v-else class="achievements__list">
        <li
          v-for="item in result.items"
          :key="`${item.achievementId}-${item.version}`"
          :class="{ achievements__earned: item.grantedAt }"
        >
          <h3>{{ achievementTitle(item) }}</h3>
          <p>
            <template v-if="achievementConditions.has(item.statKey)">
              {{ achievementConditions.get(item.statKey) }} · Reach {{ formatCount(item.target) }}
            </template>
            <template v-else>Condition unavailable</template>
            <span v-if="item.retired"> · Retired</span>
          </p>
          <p v-if="item.grantedAt" class="achievements__grant">
            Unlocked <RankingDateTime :value="item.grantedAt" />
          </p>
          <template v-else-if="!item.retired">
            <template v-if="item.value != null && Number.isFinite(item.value)">
              <p>
                Progress {{ formatCount(item.value) }} /
                {{ formatCount(item.target) }}
              </p>
              <progress
                v-if="item.target > 0"
                :aria-label="achievementTitle(item)"
                :value="Math.min(item.value, item.target)"
                :max="item.target"
              />
            </template>
            <p v-else>Progress unavailable</p>
          </template>
          <p v-if="!item.complete" class="achievements__coverage">
            Partial data coverage
          </p>
          <p v-if="validRate(item.unlockRate)" class="achievements__rate">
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
  &__summary {
    display: grid;
    gap: var(--space-2);
    margin-block: var(--space-3);
    overflow-wrap: anywhere;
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
