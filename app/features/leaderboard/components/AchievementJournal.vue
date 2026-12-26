<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import { GatewayError } from "~/shared/utils/gateway";
import UiCheckbox from "~/shared/ui/UiCheckbox.vue";
import UiFilterBar from "~/shared/ui/UiFilterBar.vue";
import UiSelect, { type SelectOption } from "~/shared/ui/UiSelect.vue";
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
import ProgressUpdated from "./ProgressUpdated.vue";
import RankingDateTime from "./RankingDateTime.vue";

const props = defineProps<{
  heroId: string;
  defaultHeroId?: string;
  heroOptions?: SelectOption[];
  initialRoster?: Promise<boolean>;
}>();
const emit = defineEmits<{ "update:heroId": [id: string] }>();
const completionPercent = new Intl.NumberFormat("en", { style: "percent" });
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
const filtering = computed(() => !!(filter.value.search || filter.value.state || filter.value.classOnly));
const differentHero = computed(() =>
  scope.value === "hero" && !!props.defaultHeroId && props.heroId !== props.defaultHeroId,
);
function clearFilters() {
  filters[scope.value] = achievementFilters();
  if (differentHero.value && props.defaultHeroId)
    emit("update:heroId", props.defaultHeroId);
}
watch(() => props.heroId, () => { filters.hero = achievementFilters(); });
watch(hasClassRules, (available) => {
  if (!available) filters.hero.classOnly = false;
});
</script>

<template>
  <div class="achievements">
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
        <span class="achievements__scope-title">
          <strong>{{ label }}</strong>
          <ProgressUpdated
            v-if="scope === id && current.result?.asOf"
            class="achievements__date"
            :value="current.result.asOf"
          />
        </span>
        <span v-if="id === 'hero' && !heroId">No hero selected</span>
        <span v-else-if="!panels[id].result">
          {{ panels[id].failed ? "Unavailable" : "Loading…" }}
        </span>
        <template v-else-if="summaries[id].active">
          <span class="achievements__progress-label">
            <span>{{ summaries[id].unlocked }} / {{ summaries[id].active }} unlocked</span>
            <b>{{ completionPercent.format(summaries[id].unlocked / summaries[id].active) }}</b>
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

    <details
      v-if="summary.latest || summary.rarest || summary.retired"
      :key="scope"
      class="achievements__details"
    >
      <summary>Unlock details</summary>
      <dl class="achievements__summary">
        <div v-if="summary.latest">
          <dt>Latest unlock</dt>
          <dd>{{ achievementTitle(summary.latest) }}</dd>
          <dd class="achievements__detail"><RankingDateTime :value="summary.latest.grantedAt" /></dd>
        </div>
        <div v-if="summary.rarest && summary.rarest.unlockRate != null">
          <dt>Rarest active unlock</dt>
          <dd>{{ achievementTitle(summary.rarest) }}</dd>
          <dd class="achievements__detail">
            {{ formatRate(summary.rarest.unlockRate) }} of {{ scope === "hero" ? "heroes" : "accounts" }}
          </dd>
        </div>
        <div v-if="summary.retired">
          <dt>Retired achievements unlocked</dt>
          <dd>{{ summary.retired }}</dd>
        </div>
      </dl>
    </details>

    <UiFilterBar
      v-model="filter.search"
      search-id="achievement-search"
      search-label="Search achievements"
      placeholder="Title or condition"
      :search-disabled="!items.length"
      :can-clear="filtering || !!filter.order || differentHero"
      @clear="clearFilters"
    >
      <UiSelect
        v-if="scope === 'hero' && heroOptions?.length"
        id="achievement-hero"
        :model-value="heroId"
        label="Hero"
        :options="heroOptions"
        @update:model-value="emit('update:heroId', $event)"
      />
      <UiSelect
        id="achievement-state"
        v-model="filter.state"
        label="Status"
        :options="states"
        :disabled="!items.length"
      />
      <UiSelect
        id="achievement-order"
        v-model="filter.order"
        label="Sort by"
        :options="orders"
        :disabled="!items.length"
      />
      <template v-if="scope === 'hero' && hasClassRules" #options>
        <UiCheckbox
          id="achievement-class"
          v-model="filter.classOnly"
          label="Class-specific achievements only"
        />
      </template>
    </UiFilterBar>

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
      <output
        v-if="items.length && filtering"
        aria-label="Matching achievements"
      >
        {{ matches.length }} of {{ items.length }} achievements
      </output>
      <p v-if="!items.length">No achievements are available yet.</p>
      <p v-else-if="!matches.length">No achievements match your filters.</p>
      <AchievementCards v-else :items="matches" :scope="scope" />
    </template>
  </div>
</template>

<style scoped lang="scss">
.achievements {
  display: grid;
  gap: var(--space-4);
  min-inline-size: 0;
  overflow-wrap: anywhere;

  dl, dd, p {
    margin: 0;
  }
  &__scopes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-3);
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
  &__scope-title, &__progress-label {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: var(--space-1) var(--space-3);
  }

  &__scope-title {
    align-items: center;
  }

  &__progress-label b {
    color: var(--progress-color);
    font-variant-numeric: tabular-nums;
  }

  &__details summary {
    inline-size: fit-content;
    min-block-size: 2rem;
    padding-block: var(--space-1);
    font-size: var(--font-size-sm);
    color: var(--color-text-highlight);
    cursor: pointer;
  }

  &__summary {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr));
    gap: var(--space-3);
    margin-block-start: var(--space-2);

    > div {
      display: grid;
      gap: var(--space-1);
      align-content: start;
      padding: var(--space-3) var(--space-4);
      background: var(--color-surface-raised);
      box-shadow: var(--frame-subtle);
    }

    dt, .achievements__detail {
      color: var(--color-text-muted);
      font-size: var(--font-size-sm);
    }

    dd {
      color: var(--color-text-primary);
      font-weight: var(--font-weight-medium);
    }
  }

  &__date {
    margin-inline-start: auto;
  }

  output {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
}
</style>
