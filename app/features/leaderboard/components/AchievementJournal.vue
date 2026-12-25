<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { GatewayError } from "~/shared/utils/gateway";
import UiCheckbox from "~/shared/ui/UiCheckbox.vue";
import UiInput, { InputType } from "~/shared/ui/UiInput.vue";
import UiSelect from "~/shared/ui/UiSelect.vue";
import {
  achievementFilters,
  achievementSummary,
  achievementTitle,
  filterAchievements,
  formatRate,
} from "../achievementRules";
import { useLeaderboardApi } from "../api/leaderboardApi";
import { usePrivateHeroPanel } from "../composables/usePrivateHeroPanel";
import type { AchievementScope } from "../types";
import AchievementCards from "./AchievementCards.vue";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";
import RankingDateTime from "./RankingDateTime.vue";

const props = defineProps<{
  heroId: string;
  initialRoster?: Promise<boolean>;
}>();
const api = useLeaderboardApi({ authenticated: true });
const scopes = [
  { id: "hero", label: "Hero" },
  { id: "player", label: "Account" },
] as const;
const states = [
  { label: "All", value: "" },
  { label: "In progress", value: "active" },
  { label: "Unlocked", value: "earned" },
  { label: "Retired", value: "retired" },
];
const orders = [
  { label: "Default", value: "" },
  { label: "Rarest first", value: "rarest" },
];

// A first account read can reach Leaderboard before Player creates the profile.
// Only a 403 on this first read waits for the concurrent roster request.
let firstRead = true;
async function readAccount(signal: AbortSignal) {
  const roster = firstRead ? props.initialRoster : undefined;
  firstRead = false;
  try {
    return await api.getPlayerAchievements(signal);
  } catch (error) {
    if (!roster || !(error instanceof GatewayError) || error.status !== 403) throw error;
    if (!await roster) throw error;
    signal.throwIfAborted();
    return api.getPlayerAchievements(signal);
  }
}

// The page remounts on sign-out or account changes. Switching heroes only
// replaces the hero read. An empty roster still allows the account read.
const panels = reactive({
  hero: usePrivateHeroPanel(
    () => props.heroId,
    async (signal) => props.heroId ? api.getHeroAchievements(props.heroId, signal) : undefined,
  ),
  player: usePrivateHeroPanel(() => "me", readAccount),
});
const filters = reactive({ hero: achievementFilters(), player: achievementFilters() });
const summaries = computed(() => ({
  hero: achievementSummary(panels.hero.result?.items ?? []),
  player: achievementSummary(panels.player.result?.items ?? []),
}));
const preferred = ref<AchievementScope>("hero");
const scope = computed(() => props.heroId ? preferred.value : "player");
const current = computed(() => panels[scope.value]);
const summary = computed(() => summaries.value[scope.value]);
const filter = computed(() => filters[scope.value]);
const items = computed(() => current.value.result?.items ?? []);
const hasClassRules = computed(() => panels.hero.result?.items.some((item) => item.heroClass));
const matches = computed(() => filterAchievements(items.value, filter.value));
watch(() => props.heroId, () => { filters.hero = achievementFilters(); });
watch(hasClassRules, (available) => {
  if (!available) filters.hero.classOnly = false;
});
</script>

<template>
  <section class="achievements" aria-labelledby="achievement-title">
    <h2 id="achievement-title">Achievements</h2>
    <div role="group" aria-label="Achievement scope" class="achievements__scopes">
      <button
        v-for="{ id, label } in scopes"
        :key="id"
        type="button"
        :aria-pressed="scope === id"
        :disabled="id === 'hero' && !heroId"
        :data-scope="id"
        @click="preferred = id"
      >
        <strong>{{ label }}</strong>
        <span v-if="id === 'hero' && !heroId">No hero selected</span>
        <span v-else-if="!panels[id].result">
          {{ panels[id].failed ? "Unavailable" : "Loading…" }}
        </span>
        <template v-else-if="summaries[id].active">
          <span>
            {{ summaries[id].unlocked }} / {{ summaries[id].active }} unlocked
            <template v-if="panels[id].failed"> · Last known</template>
          </span>
          <progress
            aria-hidden="true"
            :value="summaries[id].unlocked"
            :max="summaries[id].active"
          />
        </template>
        <span v-else>No active achievements</span>
      </button>
    </div>

    <p class="achievements__scope-note">
      {{ scope === "hero" ? "Progress for this hero only." : "Shared progress across your heroes." }}
    </p>
    <LeaderboardLoadState
      :loading="current.busy && !current.result"
      loading-label="Loading achievements…"
      :failed="current.failed && !current.result"
      error="Your achievements are unavailable right now. Please try again."
      error-title="Achievements could not be loaded"
      @retry="current.load"
    />
    <template v-if="current.result">
      <output v-if="current.failed" aria-label="Achievements refresh status">
        Refresh failed. Showing the last available achievements.
      </output>
      <p v-if="current.result.asOf" class="achievements__date">
        Progress as of <RankingDateTime :value="current.result.asOf" />
      </p>
      <div v-if="items.length" class="achievements__summary">
        <p v-if="summary.active">
          <strong>{{ summary.unlocked }} of {{ summary.active }} active achievements unlocked</strong>
          · {{ formatRate(summary.unlocked / summary.active) }} complete
          · {{ summary.remaining }} remaining
        </p>
        <p v-if="summary.retired">Retired achievements unlocked · {{ summary.retired }}</p>
        <p v-if="summary.latest">
          Latest unlock · {{ achievementTitle(summary.latest) }}
          · <RankingDateTime :value="summary.latest.grantedAt" />
        </p>
        <p v-if="summary.rarest && summary.rarest.unlockRate != null">
          Rarest active unlock with a published rate · {{ achievementTitle(summary.rarest) }}
          ({{ formatRate(summary.rarest.unlockRate) }})
        </p>
      </div>
      <div v-if="items.length" class="achievements__controls">
        <UiInput
          id="achievement-search"
          v-model="filter.search"
          :type="InputType.SEARCH"
          autocomplete="off"
          label="Search achievements"
          placeholder="Title or condition"
        />
        <UiSelect
          id="achievement-state"
          v-model="filter.state"
          label="Status"
          :options="states"
        />
        <UiSelect
          id="achievement-order"
          v-model="filter.order"
          label="Sort by"
          :options="orders"
        />
      </div>
      <UiCheckbox
        v-if="scope === 'hero' && hasClassRules"
        id="achievement-class"
        v-model="filter.classOnly"
        label="Class-specific achievements only"
      />
      <output
        v-if="items.length && (filter.search || filter.state || filter.classOnly)"
        aria-label="Matching achievements"
      >
        {{ matches.length }} of {{ items.length }} achievements
      </output>
      <p v-if="!items.length">No achievements are available yet.</p>
      <p v-else-if="!matches.length">No achievements match your filters.</p>
      <AchievementCards v-else :items="matches" :scope="scope" />
    </template>
  </section>
</template>

<style scoped lang="scss">
.achievements {
  min-inline-size: 0;
  overflow-wrap: anywhere;
  h2 {
    scroll-margin-block-start: var(--hero-anchor-offset, var(--space-9));
  }
  h2, p {
    margin: 0;
  }
  &__scopes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
    margin-block: var(--space-4);
    button {
      --progress-color: var(--color-accent);
      display: grid;
      gap: var(--space-1);
      align-content: start;
      padding: var(--space-3) var(--space-4);
      border: none;
      text-align: start;
      background: var(--color-surface-raised);
      box-shadow: var(--frame-subtle);
      color: var(--color-text-muted);
      font-size: var(--font-size-sm);
      cursor: pointer;
      &[data-scope="player"] {
        --progress-color: var(--color-arcane);
      }
      &:hover:enabled, &[aria-pressed="true"] {
        color: var(--color-text-primary);
        background: var(--color-surface-overlay);
      }
      &[aria-pressed="true"] {
        box-shadow: inset 0 var(--pixel) var(--progress-color), var(--frame-subtle);
        strong {
          color: var(--progress-color);
        }
      }
      &:disabled {
        cursor: default;
      }
    }
    strong {
      font: var(--font-size-lg) var(--font-family-display);
    }
    progress {
      inline-size: 100%;
      block-size: var(--space-2);
      margin-block-start: var(--space-2);
      appearance: none;
      border: none;
      background: var(--color-surface-sunken);
      &::-webkit-progress-bar {
        background: var(--color-surface-sunken);
      }
      &::-webkit-progress-value {
        background: var(--progress-color);
      }
      &::-moz-progress-bar {
        background: var(--progress-color);
      }
    }
  }
  &__date, &__scope-note, output {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
  output {
    display: block;
    margin-block: var(--space-2);
  }
  &__summary {
    display: grid;
    gap: var(--space-2);
    margin-block: var(--space-3);
  }
  &__controls {
    display: grid;
    gap: var(--space-3);
    margin-block: var(--space-4);
    grid-template-columns: repeat(2, minmax(0, 1fr));
    > :first-child {
      grid-column: 1 / -1;
    }
    @include bp.from("md") {
      grid-template-columns: 2fr 1fr 1fr;
      > :first-child {
        grid-column: auto;
      }
    }
  }
}
</style>
