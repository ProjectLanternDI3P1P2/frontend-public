<script setup lang="ts">
import { ref, watch } from "vue";
import type { PublicRankingEntry, RankingEntry } from "../types";
import RankingRow from "./RankingRow.vue";

const props = defineProps<{
  entries: PublicRankingEntry[];
  personalEntries: RankingEntry[];
  pinned: RankingEntry[];
}>();

const table = ref<HTMLElement | null>(null);
const expandedHeroId = ref<string | null>(null);

watch(
  () => props.entries,
  () => {
    expandedHeroId.value = null;
  },
);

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
  <div
    ref="table"
    class="leaderboard-table"
    role="region"
    aria-label="Hero ranking"
    tabindex="0"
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
          <th scope="col" class="leaderboard-table__number">Level</th>
          <th scope="col" class="leaderboard-table__number">Total XP</th>
        </tr>
      </thead>
      <tbody>
        <RankingRow
          v-for="entry in entries"
          :key="entry.heroId"
          :entry="entry"
          :personal-entry="
            personalEntries.find(({ heroId }) => heroId === entry.heroId)
          "
          :expanded="expandedHeroId === entry.heroId"
          @toggle="toggle(entry.heroId)"
        />
      </tbody>
      <tfoot v-if="pinned.length">
        <tr class="leaderboard-table__pinned">
          <th colspan="6" scope="rowgroup">Your heroes</th>
        </tr>
        <RankingRow
          v-for="entry in pinned"
          :key="entry.heroId"
          :entry="entry"
          :personal-entry="entry"
          :expanded="expandedHeroId === entry.heroId"
          @toggle="toggle(entry.heroId)"
        />
      </tfoot>
    </table>
  </div>
</template>

<style scoped lang="scss">
.leaderboard-table {
  overflow-x: auto;
  border: 1px solid var(--color-border-subtle);
  background: var(--color-surface-raised);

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
