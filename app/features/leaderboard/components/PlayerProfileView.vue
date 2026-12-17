<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  onScopeDispose,
  ref,
  shallowRef,
} from "vue";
import UiPanel from "~/shared/ui/UiPanel.vue";
import UiBadge, { BadgeTone } from "~/shared/ui/UiBadge.vue";
import UiSelect from "~/shared/ui/UiSelect.vue";
import UiStat, { StatTone } from "~/shared/ui/UiStat.vue";
import { GatewayError } from "~/shared/utils/gateway";
import { useLeaderboardApi } from "../api/leaderboardApi";
import { describeLoadError } from "../composables/loadError";
import { formatWinRate } from "../leaderboardRules";
import {
  formatNumber,
  formatXpGain,
  RUN_OUTCOME_LABELS,
} from "../rankingDetailRules";
import { RunOutcome, type PlayerProfile, type ProfileQuery } from "../types";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";
import RankingDateTime from "./RankingDateTime.vue";
import RankingPagination from "./RankingPagination.vue";
import RankingRankBadge from "./RankingRankBadge.vue";

const props = defineProps<{ playerId: string; initialHero: string }>();
const api = useLeaderboardApi({ authenticated: true });
const profile = shallowRef<PlayerProfile | null>(null);
const query = ref<ProfileQuery>({
  heroId: props.initialHero,
  outcome: "",
  page: 1,
});
const historyHeading = ref<HTMLElement | null>(null);
const loading = ref(true);
const error = ref("");
const heroOptions = computed(() => [
  { label: "All heroes", value: "" },
  ...(profile.value?.heroes ?? []).map((hero) => ({
    label: hero.name,
    value: hero.heroId,
  })),
]);
const outcomes = [
  { label: "All outcomes", value: "" },
  ...Object.entries(RUN_OUTCOME_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
];
const tones = {
  [RunOutcome.VICTORY]: BadgeTone.SUCCESS,
  [RunOutcome.DEFEAT]: BadgeTone.DANGER,
  [RunOutcome.ABANDONED]: BadgeTone.NEUTRAL,
};
let controller: AbortController | undefined;

async function load(changes: Partial<ProfileQuery> = {}, focusHistory = false) {
  controller?.abort();
  controller = new AbortController();
  const { signal } = controller;
  query.value = { ...query.value, ...changes };
  loading.value = true;
  error.value = "";
  try {
    const data = await api.getPlayerProfile(
      props.playerId,
      query.value,
      signal,
    );
    if (signal.aborted) return;
    profile.value = data;
    if (focusHistory) {
      await nextTick();
      if (!signal.aborted) historyHeading.value?.focus();
    }
  } catch (cause) {
    if (signal.aborted) return;
    if (cause instanceof GatewayError && cause.status === 404) {
      profile.value = null;
      error.value = "This player or hero is no longer available.";
    } else {
      error.value = describeLoadError(cause);
    }
  } finally {
    if (!signal.aborted) loading.value = false;
  }
}
onMounted(() => load({}, !!props.initialHero));
onScopeDispose(() => controller?.abort());
</script>

<template>
  <article class="profile">
    <header>
      <h1>{{ profile?.displayName ?? "Player profile" }}</h1>
      <span v-if="profile?.publicHandle">@{{ profile.publicHandle }}</span>
      <UiBadge v-if="profile?.isDemo">Demo data</UiBadge>
    </header>
    <template v-if="profile">
      <div class="overview">
        <UiStat
          label="NG+ tier"
          :value="profile.newGamePlusLevel"
          :tone="StatTone.ACCENT"
        />
        <UiStat label="Heroes" :value="profile.heroes.length" />
        <UiStat
          label="Completed sessions"
          :value="formatNumber(profile.completedSessionCount)"
        />
      </div>
      <section>
        <h2>Heroes · All time</h2>
        <p v-if="!profile.heroes.length">No active heroes.</p>
        <ul v-else class="heroes">
          <li v-for="hero in profile.heroes" :key="hero.heroId">
            <UiPanel :title="hero.name" :heading-level="3">
              <template #actions>
                <span v-if="hero.rank"
                  >Rank <RankingRankBadge :rank="hero.rank"
                /></span>
                <span v-else>Unranked</span>
              </template>
              <p class="class-name">
                {{ hero.className }} · Level {{ hero.level }} ·
                {{ formatNumber(hero.totalXp) }} XP
              </p>
              <dl>
                <dt>Runs</dt>
                <dd>{{ formatNumber(hero.runs) }}</dd>
                <dt>Win rate</dt>
                <dd>
                  {{
                    hero.runs ? formatWinRate(hero.victories / hero.runs) : "—"
                  }}
                </dd>
                <dt>Dungeons completed</dt>
                <dd>{{ formatNumber(hero.victories) }}</dd>
                <dt>Bosses defeated</dt>
                <dd>{{ formatNumber(hero.bossesDefeated) }}</dd>
              </dl>
            </UiPanel>
          </li>
        </ul>
      </section>
      <section class="history">
        <h2 ref="historyHeading" tabindex="-1">Run history</h2>
        <div class="filters">
          <UiSelect
            id="history-hero"
            label="Hero"
            :options="heroOptions"
            :model-value="query.heroId"
            @update:model-value="load({ heroId: $event, page: 1 })"
          />
          <UiSelect
            id="history-outcome"
            label="Outcome"
            :options="outcomes"
            :model-value="query.outcome"
            @update:model-value="
              load({ outcome: $event as RunOutcome | '', page: 1 })
            "
          />
        </div>
        <template v-if="!error">
          <p v-if="!profile.totalCount && !loading">
            {{
              query.heroId || query.outcome
                ? "No runs match these filters."
                : "No runs recorded yet."
            }}
          </p>
          <ol v-if="profile.runs.length" class="runs" :aria-busy="loading">
            <li v-for="(run, index) in profile.runs" :key="index">
              <RankingDateTime :value="run.endedAt" />
              <strong>{{
                profile.heroes.find((hero) => hero.heroId === run.heroId)?.name
              }}</strong>
              <UiBadge :tone="tones[run.outcome]">{{
                RUN_OUTCOME_LABELS[run.outcome]
              }}</UiBadge>
              <span>Floor {{ run.finalFloor }}</span>
              <span class="xp">{{ formatXpGain(run.xp) }}</span>
            </li>
          </ol>
          <RankingPagination
            v-if="profile.totalCount > profile.pageSize || profile.page > 1"
            label="Run history pages"
            :page="profile.page"
            :shown="profile.runs.length"
            :page-size="profile.pageSize"
            :total-count="profile.totalCount"
            :disabled="loading"
            @page="load({ page: $event }, true)"
          />
        </template>
      </section>
    </template>
    <LeaderboardLoadState
      :loading="loading"
      :failed="!!error"
      :error="error"
      :loading-label="profile ? 'Loading runs…' : 'Loading player profile…'"
      error-title="Player profile unavailable"
      @retry="load()"
    />
  </article>
</template>

<style scoped lang="scss">
.profile,
.history {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  overflow-wrap: anywhere;
}
header,
.filters {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: var(--space-3);
}
h1,
h2,
p,
dl,
dd,
ul,
ol {
  margin: 0;
}
header span,
dt,
time {
  color: var(--color-text-muted);
}
ul,
ol {
  list-style: none;
  padding: 0;
}
.overview,
.heroes {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
  gap: var(--space-3);
}
.heroes {
  margin-top: var(--space-3);
}
.class-name,
.xp {
  color: var(--color-text-highlight);
}
.class-name {
  text-transform: capitalize;
}
dl {
  margin-top: var(--space-3);
  display: grid;
  grid-template-columns: 1fr auto;
  gap: var(--space-1);
}
dd,
.xp {
  font-variant-numeric: tabular-nums;
  text-align: end;
}
.filters > * {
  flex: 1 1 12rem;
  max-width: 22rem;
}
.runs[aria-busy="true"] {
  visibility: hidden;
}
.runs li {
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr 0.6fr 0.7fr;
  align-items: center;
  gap: var(--space-2);
  background: var(--color-surface-raised);
  padding: var(--space-3);
  border-bottom: 1px solid var(--color-border-subtle);
  > :deep(.ui-badge) {
    justify-self: start;
  }
}
@media (max-width: 46rem) {
  .runs li {
    grid-template-columns: 1fr auto;
    time {
      grid-column: 1/-1;
    }
  }
}
</style>
