<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import UiButton, { ButtonSize, ButtonVariant } from "~/shared/ui/UiButton.vue";
import { useLeaderboard } from "../composables/useLeaderboard";
import { usePublicRanking } from "../composables/usePublicRanking";
import { RANKING_PAGE_SIZE, type RankingUrlState } from "../leaderboardRules";
import {
  formatDateTime,
  hasNarrowingFilters,
  pageCount,
  pinnedHeroes,
  rankedCountLabel,
  withChange,
} from "../rankingViewRules";
import { LoadStatus } from "../types";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";
import LeaderboardTable from "./LeaderboardTable.vue";
import PlayerStatistics from "./PlayerStatistics.vue";
import RankingFilters from "./RankingFilters.vue";
import RankingPagination from "./RankingPagination.vue";
import RankingStatusBanner from "./RankingStatusBanner.vue";

const props = defineProps<{ playerId: string | null }>();
const query = defineModel<RankingUrlState>("query", { required: true });
const player = computed(() => props.playerId);
const publicPage = ref(query.value.page);
watch([player, () => query.value.page], ([id, page]) => {
  if (!id) publicPage.value = page;
});

const publicRanking = usePublicRanking(publicPage);
const personal = useLeaderboard(player, query);
const ranking = computed(() =>
  player.value ? personal.ranking.value : publicRanking.ranking.value,
);
const status = computed(() =>
  player.value ? personal.status.value : publicRanking.status.value,
);
const details = computed(() => (player.value ? personal.ranking.value : null));
const entries = computed(() => ranking.value?.entries ?? []);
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
const showTable = computed(
  () =>
    status.value === LoadStatus.READY ||
    (loading.value && entries.value.length > 0),
);
const table = ref<InstanceType<typeof LeaderboardTable> | null>(null);
const statisticsOpen = ref(false);

watch(player, () => {
  statisticsOpen.value = false;
});

function clampPage(): void {
  const response = ranking.value;
  if (
    !response ||
    response.page !== query.value.page ||
    status.value !== LoadStatus.READY
  )
    return;
  const last = pageCount(response.totalCount, RANKING_PAGE_SIZE);
  if (query.value.page > last) change({ page: last });
}

onMounted(clampPage);
watch([ranking, status], clampPage);

function change(patch: Partial<RankingUrlState>): void {
  query.value = withChange(query.value, patch);
}

function focusMyRank(): void {
  const best = me.value[0];
  if (best) table.value?.focusHero(best.heroId);
}

function reload(): void {
  if (player.value) void personal.retry();
  else void publicRanking.retry();
}

function toggleStatistics(event: Event): void {
  statisticsOpen.value = (event.currentTarget as HTMLDetailsElement).open;
}
</script>

<template>
  <div class="leaderboard">
    <header class="leaderboard__header">
      <h1>Leaderboard</h1>
      <p v-if="!player">All-time hero rankings by total XP.</p>
    </header>

    <details
      v-if="player"
      :key="player"
      class="leaderboard__statistics"
      @toggle="toggleStatistics"
    >
      <summary>My hero statistics</summary>
      <PlayerStatistics v-if="statisticsOpen" :key="player" />
    </details>

    <RankingFilters
      v-if="player"
      :state="query"
      :season-label="seasonLabel"
      @change="change"
    />

    <div v-if="showTable" class="leaderboard__toolbar">
      <p class="leaderboard__meta">
        {{ rankedCountLabel(totalCount) }}
        <template v-if="ranking?.consolidatedAt">
          · Updated
          <time :datetime="ranking.consolidatedAt">{{
            formatDateTime(ranking.consolidatedAt)
          }}</time>
        </template>
      </p>
      <div v-if="player" class="leaderboard__actions">
        <UiButton
          v-if="me.length"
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
      :loading="loading"
      loading-label="Loading leaderboard…"
      :failed="status === LoadStatus.ERROR"
      :error="player ? personal.errorMessage.value : publicRanking.errorMessage"
      error-title="The leaderboard could not be loaded"
      @retry="reload"
    />
    <div v-if="status === LoadStatus.EMPTY" class="leaderboard__empty">
      <template v-if="player && hasNarrowingFilters(query)">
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
      <LeaderboardTable
        ref="table"
        :entries="entries"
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

  &__header {
    display: grid;
    gap: var(--space-2);

    h1,
    p {
      margin: 0;
    }
  }

  &__header p,
  &__meta {
    color: var(--color-text-muted);
  }

  &__statistics {
    border: 1px solid var(--color-border-subtle);
    background-color: var(--color-surface-raised);

    summary {
      padding: var(--space-3) var(--space-4);
      font-weight: var(--font-weight-bold);
      cursor: pointer;
    }
  }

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
