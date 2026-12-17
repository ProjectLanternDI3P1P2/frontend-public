<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  RankingSort,
  type RankingPeriod,
  type RankingStatistic,
  type PublicRankingEntry,
  type RankingEntry,
} from "../types";
import RankingRow from "./RankingRow.vue";

const props = defineProps<{
  entries: PublicRankingEntry[];
  personalEntries: RankingEntry[];
  pinned: RankingEntry[];
  sort: string;
  catalogue: RankingStatistic[];
  period: RankingPeriod;
}>();

const metricColumns = computed(() => {
  const score = RankingSort.SCORE;
  switch (props.sort) {
    case RankingSort.LEVEL:
    case RankingSort.TOTAL_XP:
    case RankingSort.SCORE:
      return [RankingSort.LEVEL, RankingSort.TOTAL_XP, score];
    case RankingSort.WIN_RATE:
      return [RankingSort.WIN_RATE, "runs", score];
    default:
      return [props.sort, score];
  }
});
const labels = computed(
  () =>
    new Map([
      [RankingSort.LEVEL, "Level"],
      [RankingSort.TOTAL_XP, "Total XP"],
      [RankingSort.SCORE, "Score"],
      ["runs", "Runs"],
      ...props.catalogue.map(({ key, label }) => [key, label] as const),
    ]),
);
const columnCount = computed(() => 4 + metricColumns.value.length);
const table = ref<HTMLElement | null>(null);
const expandedHeroId = ref<string | null>(null);

watch(
  () => props.entries,
  () => {
    expandedHeroId.value = null;
  },
);

// Keep a keyboard scroll target only while the columns overflow the region.
const overflows = ref(false);
watch(table, (region, _, onCleanup) => {
  if (!region) return;
  const observer = new ResizeObserver(() => {
    overflows.value = region.scrollWidth > region.clientWidth;
  });
  observer.observe(region);
  const content = region.querySelector("table");
  if (content) observer.observe(content);
  onCleanup(() => observer.disconnect());
});

function toggle(heroId: string): void {
  expandedHeroId.value = expandedHeroId.value === heroId ? null : heroId;
}

function focusHero(heroId: string): void {
  const toggles =
    table.value?.querySelectorAll<HTMLButtonElement>("[data-hero-id]");
  const toggle = [...(toggles ?? [])].find(
    (button) => button.dataset.heroId === heroId,
  );
  toggle?.focus();
}

defineExpose({ focusHero });
</script>

<template>
  <section
    ref="table"
    class="leaderboard-table"
    aria-label="Hero ranking"
    :tabindex="overflows ? 0 : undefined"
  >
    <table>
      <caption class="visually-hidden">
        Hero ranking
      </caption>
      <thead>
        <tr>
          <th scope="col">Rank</th>
          <th scope="col">Hero</th>
          <th scope="col">Player</th>
          <th scope="col">Class</th>
          <th
            v-for="column in metricColumns"
            :key="column"
            scope="col"
            :aria-sort="column === sort ? 'descending' : undefined"
            class="leaderboard-table__number"
          >
            {{ labels.get(column) ?? column }}
          </th>
        </tr>
      </thead>
      <tbody>
        <RankingRow
          v-for="entry in entries"
          :key="entry.heroId"
          :entry="entry"
          :metric-columns="metricColumns"
          :period="period"
          :column-count="columnCount"
          :personal-entry="
            personalEntries.find(({ heroId }) => heroId === entry.heroId)
          "
          :expanded="expandedHeroId === entry.heroId"
          @toggle="toggle(entry.heroId)"
        />
      </tbody>
      <tfoot v-if="pinned.length">
        <tr class="leaderboard-table__pinned">
          <th :colspan="columnCount" scope="rowgroup">Your heroes</th>
        </tr>
        <RankingRow
          v-for="entry in pinned"
          :key="entry.heroId"
          :entry="entry"
          :metric-columns="metricColumns"
          :period="period"
          :column-count="columnCount"
          :personal-entry="entry"
          :expanded="expandedHeroId === entry.heroId"
          @toggle="toggle(entry.heroId)"
        />
      </tfoot>
    </table>
  </section>
</template>

<style scoped lang="scss">
.leaderboard-table {
  overflow-x: auto;
  margin: var(--pixel);
  background: var(--color-surface-raised);
  box-shadow: var(--frame-subtle);

  table {
    inline-size: 100%;
    border-collapse: collapse;
  }

  :deep(th),
  :deep(td) {
    padding: var(--space-3);
    border-block-end: 1px solid var(--color-border-subtle);
    vertical-align: middle;
  }

  th,
  :deep(th) {
    text-align: start;
  }

  thead th,
  &__pinned th {
    background: var(--color-surface-overlay);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    white-space: nowrap;
  }

  .leaderboard-table__number {
    text-align: end;
  }
}
</style>
