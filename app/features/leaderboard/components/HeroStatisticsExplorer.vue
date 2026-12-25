<script setup lang="ts">
import { computed, nextTick, ref, shallowRef, watch } from "vue";
import UiButton, { ButtonSize, ButtonVariant } from "~/shared/ui/UiButton.vue";
import UiInput, { InputType } from "~/shared/ui/UiInput.vue";
import UiSelect from "~/shared/ui/UiSelect.vue";
import { useLeaderboardApi } from "../api/leaderboardApi";
import { usePrivateHeroPanel } from "../composables/usePrivateHeroPanel";
import { familiesOf, matchesSearch, readExplorer, scopeLabels } from "../explorerRules";
import type { ExplorerDefinition } from "../types";
import ExplorerMeasurement from "./ExplorerMeasurement.vue";
import LeaderboardLoadState from "./LeaderboardLoadState.vue";
import RankingDateTime from "./RankingDateTime.vue";

const props = defineProps<{ heroId: string }>();
const api = useLeaderboardApi({ authenticated: true });
const category = ref(1);
const catalogue = shallowRef<ExplorerDefinition[]>([]);
const search = ref("");
const scope = ref("");
const previous = ref<{ term: string; scope: string }>();
const target = ref<number>();
const scopes = [
  { label: "All scopes", value: "" },
  ...Object.entries(scopeLabels).map(([value, label]) => ({ value, label })),
];

const { result, failed, busy, load } = usePrivateHeroPanel(
  () => [props.heroId, category.value],
  async (signal) => {
    const heroId = props.heroId;
    const requested = category.value;
    const response = await api.getHeroExplorer(heroId, requested, signal);
    return readExplorer(response, heroId, requested);
  },
);
const families = computed(() => familiesOf(catalogue.value));
const options = computed(() => families.value.map((family) => ({
  label: `${family.name} (${family.count})`,
  value: family.category,
})));
const current = computed(() => families.value.find((family) => family.category === category.value));
const searching = computed(() => !!search.value.trim() || !!scope.value);
const matches = computed(() => catalogue.value.filter((item) =>
  (!scope.value || scope.value === item.scope) &&
  matchesSearch(search.value, item.label, item.family, scopeLabels[item.scope]),
));

function clearSearch() {
  search.value = "";
  scope.value = "";
  previous.value = undefined;
}

function browse(value: number, number?: number) {
  const criteria = { term: search.value, scope: scope.value };
  clearSearch();
  if (number) previous.value = criteria;
  target.value = number;
  category.value = value;
  if (!number) void nextTick(() =>
    document.getElementById("category-title")?.scrollIntoView?.({ block: "nearest" }),
  );
}

function restoreSearch() {
  if (!previous.value) return;
  search.value = previous.value.term;
  scope.value = previous.value.scope;
  previous.value = undefined;
  document.getElementById("metric-search")?.focus();
}

watch(() => props.heroId, () => {
  clearSearch();
  target.value = undefined;
  catalogue.value = [];
  category.value = 1;
}, { flush: "sync" });

// Only retain public labels while moving between categories. A denied or
// invalid response clears the panel, including the previous measurements.
watch([result, failed], () => {
  if (result.value) catalogue.value = result.value.catalogue;
  else if (failed.value) catalogue.value = [];
});

watch([result, target], ([data, number]) => {
  if (!number || searching.value || !data?.selected.some((item) => item.number === number)) return;
  document.getElementById(`measurement-${number}`)?.focus();
  target.value = undefined;
}, { flush: "post" });
</script>

<template>
  <section id="statistics-explorer" class="explorer" aria-labelledby="explorer-title">
    <header class="explorer__heading">
      <div>
        <h2 id="explorer-title">All statistics</h2>
        <p v-if="catalogue.length">
          {{ catalogue.length }} statistics · {{ families.length }} categories
        </p>
      </div>
      <p v-if="result?.asOf">As of <RankingDateTime :value="result.asOf" /></p>
    </header>

    <div v-if="catalogue.length" class="explorer__controls">
      <UiInput
        id="metric-search"
        v-model="search"
        label="Search all statistics"
        placeholder="Try damage, gold or boss"
        :type="InputType.SEARCH"
        autocomplete="off"
      />
      <UiSelect id="metric-scope" v-model="scope" label="Scope" :options="scopes" />
      <UiButton
        v-if="searching"
        :variant="ButtonVariant.GHOST"
        :size="ButtonSize.SM"
        @click="clearSearch"
      >Clear filters</UiButton>
    </div>

    <div v-if="searching && catalogue.length" class="explorer__results">
      <output aria-label="Matching statistics">
        {{ matches.length }} {{ matches.length === 1 ? "match" : "matches" }} across all categories
      </output>
      <p v-if="!matches.length">Try another term or select a different scope.</p>
      <ul v-else role="list">
        <li v-for="item in matches" :key="item.number">
          <button type="button" @click="browse(item.category, item.number)">
            <span>{{ item.label }}<small>{{ item.family }} · {{ scopeLabels[item.scope] }}</small></span>
            <span aria-hidden="true">→</span>
          </button>
        </li>
      </ul>
    </div>

    <div v-else class="explorer__browse">
      <nav v-if="catalogue.length" aria-label="Statistic categories">
        <UiSelect
          id="metric-category"
          :model-value="category"
          label="Category"
          :options="options"
          @update:model-value="browse(Number($event))"
        />
        <ul role="list">
          <li v-for="family in families" :key="family.category">
            <button
              type="button"
              :aria-current="category === family.category ? 'true' : undefined"
              @click="browse(family.category)"
            >
              <span>{{ family.name }}</span>
              <span>{{ family.count }}</span>
            </button>
          </li>
        </ul>
      </nav>
      <div class="explorer__category">
        <UiButton
          v-if="previous"
          :size="ButtonSize.SM"
          :variant="ButtonVariant.SECONDARY"
          @click="restoreSearch"
        >← Back to matches</UiButton>
        <h3 v-if="current" id="category-title">{{ current.name }}</h3>
        <LeaderboardLoadState
          :loading="busy && !result"
          loading-label="Loading statistics…"
          :failed="failed && !result"
          error-title="These statistics could not be loaded"
          error="Please try again."
          @retry="load"
        />
        <output v-if="failed && result" aria-label="Statistics explorer refresh status">
          Refresh failed. Showing the last available statistics.
        </output>
        <p v-if="result && !result.selected.length">No detailed statistics available yet.</p>
        <ExplorerMeasurement
          v-for="item in result?.selected"
          :key="item.number"
          :item="item"
        />
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
.explorer {
  display: grid;
  gap: var(--space-4);
  margin-block: var(--space-5);
  min-inline-size: 0;
  overflow-wrap: anywhere;

  &, h3 {
    scroll-margin-block-start: var(--hero-anchor-offset, var(--space-9));
  }
  h2, h3, ul, p {
    margin: 0;
  }
  h2, h3 {
    color: var(--color-text-highlight);
  }
  h3 {
    font-size: var(--font-size-lg);
  }
  ul {
    list-style: none;
    padding: 0;
  }
  p, output, small {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
  &__heading {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: end;
    gap: var(--space-2);
  }
  &__controls {
    display: grid;
    align-items: end;
    gap: var(--space-3);
    background: var(--color-surface-raised);
    padding: var(--space-4);
    box-shadow: var(--frame-subtle);
    @include bp.from("md") {
      grid-template-columns: minmax(0, 1fr) 12rem auto;
    }
  }
  &__browse {
    display: grid;
    gap: var(--space-4);
    align-items: start;
  }
  &__category {
    display: grid;
    gap: var(--space-2);
    min-inline-size: 0;
    > .ui-button {
      justify-self: start;
    }
  }

  li button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    text-align: start;
    border: 0;
    inline-size: 100%;
    padding: var(--space-2) var(--space-3);
    min-block-size: 2.75rem;
    color: var(--color-text-primary);
    background: var(--color-surface-raised);
    cursor: pointer;
    gap: var(--space-3);
    &:hover, &[aria-current] {
      background: var(--color-surface-overlay);
      color: var(--color-text-highlight);
    }
    &[aria-current] {
      box-shadow: inset var(--pixel) 0 var(--color-accent);
    }
    > span:last-child {
      font-variant-numeric: tabular-nums;
      color: var(--color-text-muted);
    }
  }
  &__results ul {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 19rem), 1fr));
    gap: var(--space-2);
    margin-block-start: var(--space-3);
    small {
      display: block;
    }
    button {
      block-size: 100%;
      padding-block: var(--space-3);
      > span:last-child {
        color: var(--color-accent);
      }
    }
  }
  nav ul {
    display: none;
  }

  @include bp.from("md") {
    &__browse:has(nav) {
      grid-template-columns: minmax(13rem, 27%) minmax(0, 1fr);
    }
    nav {
      position: sticky;
      inset-block-start: var(--hero-anchor-offset, var(--space-9));
      .ui-select {
        display: none;
      }
      ul {
        display: grid;
        gap: 1px;
        max-block-size: calc(100dvh - var(--hero-anchor-offset, var(--space-9)) - var(--space-4));
        overflow-y: auto;
        padding: var(--space-1);
        background: var(--color-surface-sunken);
      }
    }
  }
}
</style>
