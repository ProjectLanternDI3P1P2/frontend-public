<script setup lang="ts">
import { rankingProfilePath } from "../profileRules";
import { computed, useId } from "vue";
import { useRankingHeroDetail } from "../composables/useRankingHeroDetail";
import { RANKING_PERIOD_LABELS, formatWinRate } from "../leaderboardRules";
import { parseConsolidationDate } from "../statisticsRules";
import {
  formatBossCount,
  formatDate,
  formatNumber,
  formatXpGain,
  formatXpProgress,
  NO_RUN_YET,
  RUN_OUTCOME_LABELS,
  xpPercent,
} from "../rankingDetailRules";
import { LoadStatus, type RankingPeriod, RunOutcome, type RankingEntry } from "../types";
import RankingHeroSprite from "./RankingHeroSprite.vue";
import RunParty from "./RunParty.vue";
import RankingDateTime from "./RankingDateTime.vue";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";
import UiBadge, { BadgeSize, BadgeTone } from "~/shared/ui/UiBadge.vue";
import UiProgressBar from "~/shared/ui/UiProgressBar.vue";
import UiStat from "~/shared/ui/UiStat.vue";

const props = defineProps<{ entry: RankingEntry; period: RankingPeriod }>();

const { status, detail, errorMessage, retry } = useRankingHeroDetail(
  () => props.entry.heroId,
);

const profileLink = computed(() => rankingProfilePath(props.entry));
const runsHeadingId = `ranking-row-detail-runs-${useId()}`;

const OUTCOME_TONES: Record<RunOutcome, BadgeTone> = {
  [RunOutcome.VICTORY]: BadgeTone.SUCCESS,
  [RunOutcome.DEFEAT]: BadgeTone.DANGER,
  [RunOutcome.ABANDONED]: BadgeTone.NEUTRAL,
};

const percent = computed(() =>
  detail.value
    ? xpPercent(detail.value.xpIntoLevel, detail.value.xpForNextLevel)
    : null,
);
const winRate = computed(() => {
  const { runs, winRate } = props.entry;
  if (!Number.isFinite(runs) || runs <= 0) return null;
  const value = formatWinRate(winRate);
  return value === "—" ? null : value;
});
const bossCount = computed(() =>
  formatBossCount(detail.value?.bossesDefeated, detail.value?.bossesCovered),
);
const runs = computed(() => (detail.value?.lastRuns ?? []).slice(0, 4));
</script>

<template>
  <section
    class="ranking-row-detail"
    :aria-busy="status === LoadStatus.LOADING"
  >
    <LeaderboardLoadState
      :loading="status === LoadStatus.LOADING"
      loading-label="Loading hero detail…"
      :failed="status === LoadStatus.ERROR"
      :error="errorMessage"
      error-title="Hero detail unavailable"
      @retry="retry"
    />

    <template v-if="status === LoadStatus.READY && detail">
      <h2 class="ranking-row-detail__subtitle">
        Ranking ({{ RANKING_PERIOD_LABELS[period] }})
      </h2>
      <dl class="ranking-row-detail__facts">
        <div v-if="Number.isFinite(entry.runs)" class="ranking-row-detail__fact">
          <dt>Runs</dt>
          <dd>{{ formatNumber(entry.runs) }}</dd>
        </div>
        <div v-if="winRate !== null" class="ranking-row-detail__fact">
          <dt>Win rate</dt>
          <dd>{{ winRate }}</dd>
        </div>
        <div v-if="parseConsolidationDate(entry.lastActivityAt)" class="ranking-row-detail__fact">
          <dt>Last activity</dt>
          <dd><RankingDateTime :value="entry.lastActivityAt" /></dd>
        </div>
      </dl>

      <h2 class="ranking-row-detail__subtitle">Hero career (All time)</h2>
      <RankingHeroSprite :class-code="detail.heroClass" :visual="detail.visual" />
      <dl v-if="detail.visual?.equipment" class="ranking-row-detail__facts">
        <div class="ranking-row-detail__fact">
          <dt>Equipment</dt>
          <dd>{{ detail.visual.equipment.map(({ name }) => name).join(", ") || "None equipped" }}</dd>
        </div>
      </dl>
      <dl class="ranking-row-detail__facts">
        <div v-if="Number.isFinite(detail.level)" class="ranking-row-detail__fact">
          <dt>Current level</dt>
          <dd>{{ formatNumber(detail.level) }}</dd>
        </div>
        <div v-if="Number.isFinite(detail.ngTier)" class="ranking-row-detail__fact">
          <dt>NG+ tier</dt>
          <dd>NG+{{ detail.ngTier }}</dd>
        </div>
        <div v-if="parseConsolidationDate(detail.createdAt)" class="ranking-row-detail__fact">
          <dt>Created</dt>
          <dd>
            <time :datetime="detail.createdAt ?? undefined">{{
              formatDate(detail.createdAt)
            }}</time>
          </dd>
        </div>
      </dl>

      <div v-if="percent !== null" class="ranking-row-detail__progress">
        <UiProgressBar
          :value="detail.xpIntoLevel"
          :max="detail.xpForNextLevel"
          :label="formatXpProgress(detail.xpIntoLevel, detail.xpForNextLevel)"
        />
        <p class="ranking-row-detail__percent">
          {{ percent }}% to level {{ detail.level + 1 }}
        </p>
      </div>

      <div class="ranking-row-detail__body">
        <section
          class="ranking-row-detail__runs"
          :aria-labelledby="runsHeadingId"
        >
          <h3 :id="runsHeadingId" class="ranking-row-detail__subtitle">
            Last 4 runs <span v-if="detail.isDemo">(Demo)</span>
          </h3>
          <p v-if="runs.length === 0" class="ranking-row-detail__empty">
            {{ NO_RUN_YET }}
          </p>
          <ul v-else class="ranking-row-detail__run-list">
            <li v-for="(run, index) in runs" :key="`${run.endedAt}-${index}`">
              <div class="ranking-row-detail__run">
                <UiBadge
                  :tone="OUTCOME_TONES[run.outcome]"
                  :size="BadgeSize.SM"
                  >{{ RUN_OUTCOME_LABELS[run.outcome] ?? run.outcome }}</UiBadge
                >
                <RunParty :run="run" />
                <span v-if="Number.isFinite(run.finalFloor)">Floor {{ run.finalFloor }}</span>
                <span v-if="Number.isFinite(run.xp)">{{ formatXpGain(run.xp) }}</span>
                <RankingDateTime
                  v-if="parseConsolidationDate(run.endedAt)"
                  class="ranking-row-detail__muted"
                  :value="run.endedAt"
                />
              </div>
            </li>
          </ul>
          <NuxtLink
            v-if="profileLink"
            :to="`${profileLink}?heroId=${encodeURIComponent(entry.heroId)}`"
          >
            View full run history
          </NuxtLink>
        </section>

        <div v-if="bossCount !== null || Number.isFinite(detail.deepestFloor)" class="ranking-row-detail__stats">
          <UiStat
            v-if="bossCount !== null"
            label="Bosses defeated"
            :value="bossCount"
          />
          <UiStat
            v-if="Number.isFinite(detail.deepestFloor)"
            label="Deepest floor"
            :value="formatNumber(detail.deepestFloor)"
          />
        </div>
      </div>
    </template>
  </section>
</template>

<style scoped lang="scss">
.ranking-row-detail {
  display: grid;
  gap: var(--space-4);

  &__subtitle {
    margin: 0;
    color: var(--color-text-highlight);
    font-family: var(--font-family-display);
  }

  &__facts {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-5);
    margin: 0;
  }

  &__fact {
    display: grid;
    gap: var(--space-1);

    dt {
      color: var(--color-text-muted);
      font-size: var(--font-size-sm);
    }

    dd {
      margin: 0;
      font-weight: var(--font-weight-bold);
    }
  }

  &__progress {
    --progress-track-color: var(--color-border-strong);
    display: grid;
    gap: var(--space-1);
  }

  &__percent,
  &__empty {
    margin: 0;
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  &__body {
    display: grid;
    gap: var(--space-4);

    &:has(> .ranking-row-detail__stats) {
      @include bp.from("md") {
        grid-template-columns: 2fr 1fr;
      }
    }
  }

  &__runs {
    display: grid;
    gap: var(--space-2);
    align-content: start;
  }

  &__run-list {
    display: grid;
    gap: var(--space-2);
    margin: 0;
    padding: 0;

    // Keep native list semantics for VoiceOver while hiding the bullets.
    > li::marker {
      font-size: 0;
    }
  }

  &__run {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    background-color: var(--color-surface-base);
  }

  &__muted {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  &__stats {
    display: grid;
    gap: var(--space-3);
    align-content: start;
  }
}
</style>
