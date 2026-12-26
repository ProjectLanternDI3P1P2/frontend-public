<script setup lang="ts">
import { computed, nextTick, onMounted, ref } from "vue";
import UiPanel from "~/shared/ui/UiPanel.vue";
import UiBadge, { BadgeTone } from "~/shared/ui/UiBadge.vue";
import UiSelect from "~/shared/ui/UiSelect.vue";
import UiStat, { StatTone } from "~/shared/ui/UiStat.vue";
import { formatWinRate } from "../leaderboardRules";
import {
  formatBossCount,
  formatNumber,
  formatXpGain,
  RUN_OUTCOME_LABELS,
} from "../rankingDetailRules";
import { RunOutcome, type PlayerProfile, type ProfileQuery } from "../types";

import RunParty from "./RunParty.vue";
import RankingDateTime from "./RankingDateTime.vue";
import RankingPagination from "./RankingPagination.vue";
import RankingHeroSprite from "./RankingHeroSprite.vue";
import RankingRankBadge from "./RankingRankBadge.vue";

const props = defineProps<{
  profile: PlayerProfile;
  query: ProfileQuery;
  loading: boolean;
}>();
const emit = defineEmits<{ change: [query: ProfileQuery] }>();
const historyHeading = ref<HTMLElement | null>(null);
const highestLevel = computed(() =>
  props.profile.heroes.length
    ? formatNumber(Math.max(...props.profile.heroes.map((hero) => hero.level)))
    : "Unavailable",
);
const heroCards = computed(() => props.profile.heroes.map((hero) => ({
  hero,
  bossCount: formatBossCount(hero.bossesDefeated, props.profile.bossesCovered),
})));
const heroOptions = computed(() => [
  { label: "All heroes", value: "" },
  ...props.profile.heroes.map((hero) => ({
    label: hero.name,
    value: hero.heroId,
  })),
]);
const parties = [
  { label: "All runs", value: "" },
  { label: "Solo", value: "solo" },
  { label: "Group", value: "group" },
];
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

function load(changes: Partial<ProfileQuery>, focusHistory = false) {
  emit("change", { ...props.query, ...changes });
  if (focusHistory) void nextTick(() => historyHeading.value?.focus());
}

onMounted(() => {
  if (props.query.heroId) historyHeading.value?.focus();
});
</script>

<template>
  <article class="profile">
    <header>
      <h1>{{ profile.displayName }}</h1>
      <span v-if="profile.publicHandle">@{{ profile.publicHandle }}</span>
      <UiBadge v-if="profile.isDemo">Demo data</UiBadge>
    </header>

    <div class="overview">
      <UiStat
        label="NG+ tier"
        :value="formatNumber(profile.newGamePlusLevel)"
        :tone="StatTone.ACCENT"
      />
      <UiStat label="Heroes" :value="profile.heroes.length" />
      <UiStat label="Highest level" :value="highestLevel" />
      <UiStat
        label="Completed sessions"
        :value="formatNumber(profile.completedSessionCount)"
      />
    </div>
    <section>
      <h2>Heroes (All time)</h2>
      <p v-if="!profile.heroes.length">No active heroes.</p>
      <ul v-else class="heroes">
        <li v-for="{ hero, bossCount } in heroCards" :key="hero.heroId">
          <UiPanel :title="hero.name" :heading-level="3">
            <template #actions>
              <span v-if="hero.rank"
                >Rank <RankingRankBadge :rank="hero.rank"
              /></span>
              <span v-else>Unranked</span>
            </template>
            <RankingHeroSprite :class-code="hero.className" :visual="hero.visual" />
            <p class="class-name">
              {{ hero.className }}, Level {{ hero.level }}
              <span class="hero-xp">({{ formatNumber(hero.totalXp) }} XP)</span>
            </p>
            <dl>
              <template v-if="hero.visual?.equipment">
                <dt>Equipment</dt>
                <dd>{{ hero.visual.equipment.map(({ name }) => name).join(", ") || "None equipped" }}</dd>
              </template>
              <template v-if="Number.isFinite(hero.runs)">
                <dt>Runs</dt>
                <dd>{{ formatNumber(hero.runs) }}</dd>
              </template>
              <template
                v-if="hero.runs > 0 && Number.isFinite(hero.runs) && Number.isFinite(hero.victories)"
              >
                <dt>Win rate</dt>
                <dd>{{ formatWinRate(hero.victories / hero.runs) }}</dd>
              </template>
              <template v-if="Number.isFinite(hero.victories)">
                <dt>Dungeons completed</dt>
                <dd>{{ formatNumber(hero.victories) }}</dd>
              </template>
              <template v-if="bossCount !== null">
                <dt>Bosses defeated</dt>
                <dd>{{ bossCount }}</dd>
              </template>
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
          id="history-party"
          label="Party at start"
          :options="parties"
          :model-value="query.party"
          @update:model-value="
            load({ party: $event as ProfileQuery['party'], page: 1 })
          "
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

      <p v-if="!profile.totalCount && !loading">
        {{
          query.heroId || query.outcome || query.party
            ? "No runs match these filters."
            : "No runs recorded yet."
        }}
      </p>
      <ol v-if="profile.runs.length" class="runs" :aria-busy="loading">
        <li v-for="(run, index) in profile.runs" :key="index">
          <RankingDateTime :value="run.endedAt" />
          <div class="run-hero">
            <strong>{{
              profile.heroes.find((hero) => hero.heroId === run.heroId)?.name
            }}</strong>
            <RunParty :run="run" />
          </div>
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
    </section>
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
.hero-xp {
  white-space: nowrap;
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
.run-hero {
  display: grid;
  gap: var(--space-1);
}
.runs li {
  display: grid;
  grid-template-columns: 1.4fr 1.6fr 1fr 0.6fr 0.7fr;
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
