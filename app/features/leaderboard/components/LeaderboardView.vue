<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useId, watch } from "vue";
import UiButton, { ButtonSize, ButtonVariant } from "~/shared/ui/UiButton.vue";
import UiIconButton, { IconButtonSize } from "~/shared/ui/UiIconButton.vue";
import UiNotice from "~/shared/ui/UiNotice.vue";
import { useLeaderboard } from "../composables/useLeaderboard";
import { usePublicRanking } from "../composables/usePublicRanking";
import { RANKING_PAGE_SIZE, type RankingUrlState } from "../leaderboardRules";
import {
  hasNarrowingFilters,
  pageCount,
  periodLabel,
  pinnedHeroes,
  podiumEntries,
  rankedCountLabel,
  withChange,
} from "../rankingViewRules";
import { LoadStatus, RankingPeriod } from "../types";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";
import LeaderboardPodium from "./LeaderboardPodium.vue";
import LeaderboardTable from "./LeaderboardTable.vue";
import MyRank from "./MyRank.vue";
import RankingDateTime from "./RankingDateTime.vue";
import RankingFilters from "./RankingFilters.vue";
import RankingPagination from "./RankingPagination.vue";
import RankingStatusBanner from "./RankingStatusBanner.vue";

const props = defineProps<{ playerId: string | null }>();
const query = defineModel<RankingUrlState>("query", { required: true });
const player = computed(() => props.playerId);
const publicQuery = shallowRef(query.value);
watch([player, query], ([id, next]) => {
  if (!id) publicQuery.value = next;
});

const publicRanking = usePublicRanking(publicQuery);
const personal = useLeaderboard(player, query);
const ranking = computed(() =>
  player.value ? personal.ranking.value : publicRanking.ranking.value,
);
const status = computed(() =>
  player.value ? personal.status.value : publicRanking.status.value,
);
const details = computed(() => (player.value ? personal.ranking.value : null));
const catalogue = computed(() => ranking.value?.catalogue ?? []);
const scoreRules = computed(() => catalogue.value.filter((rule) => rule.counted));
const unavailable = computed(() =>
  scoreRules.value
    .filter((rule) => rule.covered === false)
    .map((rule) => rule.label)
    .join(", "),
);
const scoreFormula = computed(() =>
  scoreRules.value
    .map((rule) =>
      rule.multiplier === 1 ? rule.label : `${rule.label} × ${rule.multiplier}`,
    )
    .join(" + "),
);
const entries = computed(() => ranking.value?.entries ?? []);
const podium = computed(() =>
  podiumEntries(entries.value, ranking.value?.page ?? query.value.page),
);
const rows = computed(() => entries.value.slice(podium.value.length));
const me = computed(() => details.value?.me ?? []);
const pinned = computed(() =>
  pinnedHeroes(me.value, details.value?.entries ?? []),
);
const seasonLabel = computed(
  () =>
    details.value?.season.label ?? publicRanking.ranking.value?.season.label,
);
const totalCount = computed(() => ranking.value?.totalCount ?? 0);
const loading = computed(() => status.value === LoadStatus.LOADING);
const showRanking = computed(
  () =>
    !!ranking.value &&
    (ranking.value.period ?? ranking.value.periodInfo?.kind ?? RankingPeriod.ALL_TIME) === query.value.period &&
    status.value !== LoadStatus.ERROR,
);
const periodInfo = computed(() => showRanking.value ? ranking.value?.periodInfo : undefined);
const showTable = computed(() => showRanking.value && entries.value.length > 0);
const table = ref<InstanceType<typeof LeaderboardTable> | null>(null);
const steps = ref<InstanceType<typeof LeaderboardPodium> | null>(null);
const infoOpen = ref(false);
const infoId = useId();

// A visit can start on any shared page. Keep its publication until the
// player starts over, even if several subsequent pages use the newer one.
const firstPublication = ref<string | null>();
const showUpdate = computed(
  () =>
    showRanking.value &&
    ranking.value?.page !== 1 &&
    firstPublication.value !== undefined &&
    ranking.value?.consolidatedAt !== firstPublication.value,
);
const updateText = ref<HTMLElement | null>(null);
const heading = ref<HTMLElement | null>(null);
watch(updateText, (message) => {
  // Avoid moving focus if the user has already moved on to another control.
  if (document.activeElement === document.body) message?.focus();
});
watch(player, () => {
  firstPublication.value = undefined;
});

function syncPage(): void {
  const response = ranking.value;
  if (
    !response ||
    response.page !== query.value.page ||
    status.value !== LoadStatus.READY
  )
    return;
  if (response.page === 1 || firstPublication.value === undefined)
    firstPublication.value = response.consolidatedAt;

  const last = pageCount(response.totalCount, RANKING_PAGE_SIZE);
  if (!showUpdate.value && query.value.page > last) change({ page: last });
}

onMounted(syncPage);
watch([ranking, status], syncPage);

function change(patch: Partial<RankingUrlState>): void {
  query.value = withChange(query.value, patch);
}

function restart(): void {
  heading.value?.focus();
  change({ page: 1 });
}

function focusMyRank(): void {
  const best = me.value[0];
  if (!best) return;
  steps.value?.focusHero(best.heroId);
  table.value?.focusHero(best.heroId);
}

function reload(): void {
  if (player.value) void personal.retry();
  else void publicRanking.retry();
}
</script>

<template>
  <div class="leaderboard">
    <header>
      <div class="leaderboard__heading">
        <h1 ref="heading" class="leaderboard__title" tabindex="-1">
          Leaderboard
        </h1>
        <UiIconButton
          label="About leaderboard updates"
          :size="IconButtonSize.SM"
          :aria-expanded="infoOpen"
          :aria-controls="infoId"
          @click="infoOpen = !infoOpen"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            aria-hidden="true"
            focusable="false"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 11v5M12 8h.01" />
          </svg>
        </UiIconButton>
        <nav v-if="player" aria-label="My progress" class="leaderboard__progress">
          <NuxtLink to="/leaderboard/statistics" class="leaderboard__statistics-link">
            My hero statistics
          </NuxtLink>
          <NuxtLink to="/leaderboard/statistics?section=achievements">
            Achievements
          </NuxtLink>
        </nav>
      </div>
      <p v-show="infoOpen" :id="infoId" class="leaderboard__info">
        The leaderboard may take a little time to update after a game.
        <span v-if="scoreFormula" class="leaderboard__formula">
          <strong>{{ unavailable ? "Scoring rules" : "Score" }}</strong> = {{ scoreFormula }}
        </span>
      </p>
    </header>

    <RankingFilters
      :state="query"
      :catalogue="catalogue"
      :season-label="seasonLabel"
      @change="change"
    />

    <MyRank v-if="showRanking && me.length" :heroes="me" :aria-busy="loading" />

    <div v-if="status !== LoadStatus.ERROR" class="leaderboard__toolbar">
      <p v-if="showTable || periodInfo" class="leaderboard__meta">
        {{ periodLabel(ranking?.period ?? query.period, seasonLabel) }} ·
        {{ rankedCountLabel(totalCount) }}
        <template v-if="ranking?.consolidatedAt">
          · Updated
          <RankingDateTime :value="ranking.consolidatedAt" />
        </template>
        <template v-else> · Update time unknown</template>
        <span v-if="periodInfo?.startAt" class="leaderboard__window">
          From <RankingDateTime :value="periodInfo.startAt" />
          <template v-if="periodInfo.endAt">
            until <RankingDateTime :value="periodInfo.endAt" /> (exclusive)
          </template>
        </span>
        <span v-if="query.period !== RankingPeriod.ALL_TIME" class="leaderboard__window">
          Hero levels show career progress. XP, wins and activity cover the selected period.
        </span>
        <span v-if="periodInfo?.complete === false" class="leaderboard__coverage">
          Partial period coverage
        </span>
        <span v-if="unavailable" class="leaderboard__coverage">
          Partial score · Unavailable inputs — {{ unavailable }}
        </span>
      </p>
      <div class="leaderboard__actions">
        <UiButton
          v-if="player && showTable && me.length"
          :size="ButtonSize.SM"
          :variant="ButtonVariant.SECONDARY"
          :disabled="loading"
          @click="focusMyRank"
        >
          Jump to my rank
        </UiButton>
        <UiButton
          :size="ButtonSize.SM"
          :variant="ButtonVariant.GHOST"
          :busy="loading"
          @click="reload"
        >
          Refresh
        </UiButton>
      </div>
    </div>

    <LeaderboardLoadState
      :loading="loading && !showRanking"
      loading-label="Loading leaderboard…"
      :failed="status === LoadStatus.ERROR"
      :error="
        player ? personal.errorMessage.value : publicRanking.errorMessage.value
      "
      error-title="The leaderboard could not be loaded"
      @retry="reload"
    />
    <UiNotice v-if="showUpdate" class="leaderboard__update">
      <div class="leaderboard__update-content">
        <span ref="updateText" tabindex="-1">
          The leaderboard was updated.
          <template v-if="entries.length">
            Some heroes may have moved between pages.
          </template>
          <template v-else>This page is now empty.</template>
        </span>
        <UiButton
          :size="ButtonSize.SM"
          :variant="ButtonVariant.SECONDARY"
          :disabled="loading"
          @click="restart"
        >
          Back to page 1
        </UiButton>
      </div>
    </UiNotice>
    <div
      v-if="showRanking && !totalCount"
      class="leaderboard__empty"
      :aria-busy="loading"
    >
      <template v-if="hasNarrowingFilters(query)">
        <p>No hero matches your filters.</p>
        <UiButton
          :size="ButtonSize.SM"
          :variant="ButtonVariant.SECONDARY"
          @click="change({ heroClass: null, search: '' })"
        >
          Clear filters
        </UiButton>
      </template>
      <p v-else>No heroes are ranked for this period yet.</p>
    </div>
    <template v-else-if="showTable">
      <RankingStatusBanner
        v-if="details"
        :status="details.status"
        :detail="details.statusDetail"
      />
      <LeaderboardPodium
        v-if="podium.length"
        ref="steps"
        :aria-busy="loading"
        :sort="ranking?.sort ?? query.sort"
        :period="ranking?.period ?? query.period"
        :entries="podium"
        :catalogue="catalogue"
        :personal-entries="details?.entries ?? []"
      />
      <LeaderboardTable
        v-if="rows.length || pinned.length"
        ref="table"
        :aria-busy="loading"
        :sort="ranking?.sort ?? query.sort"
        :period="ranking?.period ?? query.period"
        :entries="rows"
        :catalogue="catalogue"
        :personal-entries="details?.entries ?? []"
        :pinned="pinned"
      />
      <RankingPagination
        v-if="totalCount > RANKING_PAGE_SIZE || query.page > 1"
        :shown="entries.length"
        :total-count="totalCount"
        :page="ranking?.page ?? query.page"
        :page-size="RANKING_PAGE_SIZE"
        :disabled="loading"
        @page="change({ page: $event })"
      />
    </template>
  </div>
</template>

<style scoped lang="scss">
.leaderboard {
  display: grid;
  gap: var(--space-5);
  min-inline-size: 0;

  &__title {
    margin: 0;
  }

  &__heading {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2);
  }

  &__info {
    margin: var(--space-2) 0 0;
    color: var(--color-text-muted);
  }

  &__formula {
    display: block;
    margin-block-start: var(--space-2);
  }

  &__window {
    display: block;
  }

  &__coverage {
    display: block;
    margin-block-start: var(--space-1);
    color: var(--color-text-highlight);
  }

  &__actions {
    margin-inline-start: auto;
  }

  &__progress {
    display: flex;
    flex-wrap: wrap;
    column-gap: var(--space-4);
    margin-inline-start: auto;
    font-weight: var(--font-weight-bold);
    a {
      display: inline-flex;
      align-items: center;
      min-block-size: 2.75rem;
    }
  }

  &__update-content,
  &__toolbar,
  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
  }

  &__toolbar {
    justify-content: space-between;
  }

  &__meta {
    color: var(--color-text-muted);
    margin: 0;
    font-size: var(--font-size-sm);
  }

  &__empty {
    display: grid;
    justify-items: center;
    gap: var(--space-2);
    border: 1px solid var(--color-border-subtle);
    padding: var(--space-5);
  }
}
</style>
