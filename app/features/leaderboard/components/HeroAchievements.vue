<script setup lang="ts">
import { computed, ref, watch } from "vue";
import UiInput, { InputType } from "~/shared/ui/UiInput.vue";
import UiSelect from "~/shared/ui/UiSelect.vue";
import { matchesSearch } from "../explorerRules";
import {
  achievementConditions,
  achievementSummary,
  achievementTitle,
  validRate,
} from "../achievementRules";
import { usePrivateHeroPanel } from "../composables/usePrivateHeroPanel";
import { useLeaderboardApi } from "../api/leaderboardApi";
import { formatCount } from "../statisticsRules";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";
import RankingDateTime from "./RankingDateTime.vue";

// PlayerStatistics mounts a fresh instance for each selected hero and account.
const props = defineProps<{ heroId: string }>();
const api = useLeaderboardApi({ authenticated: true });
const { result, failed, load } = usePrivateHeroPanel(
  () => props.heroId,
  (signal) => api.getHeroAchievements(props.heroId, signal),
);
const summary = computed(() => achievementSummary(result.value?.items ?? []));
const rate = new Intl.NumberFormat("en-GB", {
  style: "percent",
  maximumFractionDigits: 2,
});
const search = ref("");
const filter = ref("");
const states = [
  { label: "All achievements", value: "" },
  { label: "In progress", value: "active" },
  { label: "Unlocked", value: "earned" },
  { label: "Retired", value: "retired" },
];
const matches = computed(() => result.value?.items.filter((item) => {
  const state = item.retired ? "retired" : item.grantedAt ? "earned" : "active";
  return (!filter.value || filter.value === state) && matchesSearch(
    search.value,
    achievementTitle(item),
    achievementConditions.get(item.statKey) ?? "",
  );
}) ?? []);
watch(() => props.heroId, () => {
  search.value = "";
  filter.value = "";
});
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
      <div v-if="result.items.length" class="achievements__controls">
        <UiInput
          id="achievement-search"
          v-model="search"
          :type="InputType.SEARCH"
          autocomplete="off"
          label="Search achievements"
          placeholder="Title or condition"
        />
        <UiSelect
          id="achievement-state"
          v-model="filter"
          label="Status"
          :options="states"
        />
      </div>
      <output v-if="result.items.length && (search || filter)" aria-label="Matching achievements">
        {{ matches.length }} of {{ result.items.length }} achievements
      </output>
      <p v-if="!result.items.length">
        No achievements are available for this hero yet.
      </p>
      <p v-else-if="!matches.length">No achievements match your search and status.</p>
      <ul v-else class="achievements__list">
        <li
          v-for="item in matches"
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
  h2 {
    scroll-margin-block-start: var(--hero-anchor-offset, var(--space-9));
  }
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
  &__controls {
    display: grid;
    gap: var(--space-3);
    margin-block: var(--space-4);
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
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
