<script setup lang="ts">
import { computed } from "vue";
import UiBadge, { BadgeSize, BadgeTone } from "~/shared/ui/UiBadge.vue";
import { formatMeasurement, measurementLabelParts, scopeLabels } from "../explorerRules";
import type { ExplorerItem } from "../types";

const props = defineProps<{ item: ExplorerItem }>();
const values = computed(() => {
  if (props.item.status === "unavailable") return [];
  return props.item.values.map(({ label, value }) => ({
    label: measurementLabelParts(label),
    display: formatMeasurement(value, props.item.unit),
  }));
});
const single = computed(() => values.value[0]);
</script>

<template>
  <article
    :id="`measurement-${item.number}`"
    class="measurement"
    tabindex="-1"
    :aria-labelledby="`metric-title-${item.number}`"
  >
    <div class="measurement__identity">
      <h4 :id="`metric-title-${item.number}`">{{ item.label }}</h4>
      <div class="measurement__scope">
        <UiBadge :size="BadgeSize.SM">{{ scopeLabels[item.scope] }}</UiBadge>
        <UiBadge
          v-if="item.status === 'partial'"
          :size="BadgeSize.SM"
          :tone="BadgeTone.RARITY"
          outlined
        >Partial data</UiBadge>
      </div>
    </div>
    <details v-if="values.length > 1">
      <summary>Breakdown ({{ values.length }})</summary>
      <dl>
        <div v-for="(row, index) in values" :key="index">
          <dt v-if="row.label.length" class="measurement__label">
            <span v-for="(part, partIndex) in row.label" :key="partIndex">{{ part }}</span>
          </dt>
          <dt v-else>Result {{ index + 1 }}</dt>
          <dd>{{ row.display ?? "Missing data" }}</dd>
        </div>
      </dl>
    </details>
    <div v-else class="measurement__single">
      <strong v-if="single?.display">{{ single.display }}</strong>
      <span v-else-if="item.notOccurred">No qualifying activity</span>
      <span v-else>Missing data</span>
      <small v-if="single?.label.length" class="measurement__label">
        <span v-for="(part, index) in single.label" :key="index">{{ part }}</span>
      </small>
    </div>
  </article>
</template>

<style scoped lang="scss">
.measurement {
  display: grid;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-4);
  background: var(--color-surface-raised);
  overflow-wrap: anywhere;
  font-variant-numeric: tabular-nums;
  scroll-margin-block-start: var(--hero-anchor-offset, var(--space-9));

  &:focus {
    outline: var(--pixel) solid var(--color-focus-ring);
  }

  h4, dd, dl {
    margin: 0;
  }
  h4 {
    font: inherit;
    font-weight: var(--font-weight-medium);
  }
  &__scope {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
    margin-block-start: var(--space-1);
  }
  &__label {
    display: flex;
    flex-wrap: wrap;
    column-gap: var(--space-2);
  }
  small {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
  summary {
    color: var(--color-text-highlight);
  }
  &__single {
    display: grid;
    color: var(--color-text-muted);
    strong {
      color: var(--color-text-primary);
      font-size: var(--font-size-lg);
      line-height: var(--line-height-tight);
    }
  }

  details[open] {
    grid-column: 1 / -1;
  }
  summary {
    padding-block: var(--space-2);
    cursor: pointer;
  }
  dl {
    background: var(--color-surface-sunken);
    padding-inline: var(--space-3);
    > div {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      column-gap: var(--space-4);
      padding-block: var(--space-2);
      + div {
        border-block-start: 1px solid var(--color-border-subtle);
      }
    }
  }
  dd {
    font-weight: var(--font-weight-bold);
    color: var(--color-text-highlight);
  }

  @include bp.from("sm") {
    grid-template-columns: minmax(0, 1fr) minmax(0, 42%);
    gap: var(--space-3);
    &__single,
    details:not([open]) {
      text-align: end;
    }
    &__single .measurement__label {
      justify-content: end;
    }
  }
}
</style>
