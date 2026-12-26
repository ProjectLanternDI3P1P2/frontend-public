<script setup lang="ts">
import UiButton, { ButtonVariant } from "./UiButton.vue";
import UiInput, { InputType } from "./UiInput.vue";

defineProps<{
  searchId: string;
  searchLabel: string;
  placeholder?: string;
  searchDisabled?: boolean;
  canClear: boolean;
}>();
defineEmits<{ clear: [] }>();
const search = defineModel<string>({ required: true });
</script>

<template>
  <div class="ui-filter-bar" role="search" :aria-label="searchLabel">
    <div class="ui-filter-bar__fields">
      <UiInput
        :id="searchId"
        class="ui-filter-bar__search"
        :model-value="search"
        :label="searchLabel"
        :placeholder="placeholder"
        :disabled="searchDisabled"
        :type="InputType.SEARCH"
        autocomplete="off"
        @update:model-value="search = String($event)"
      />
      <slot />
      <UiButton
        class="ui-filter-bar__clear"
        :variant="ButtonVariant.GHOST"
        :disabled="!canClear"
        @click="$emit('clear')"
      >Clear filters</UiButton>
    </div>
    <div v-if="$slots.options" class="ui-filter-bar__options">
      <slot name="options" />
    </div>
  </div>
</template>

<style scoped lang="scss">
.ui-filter-bar {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  background: var(--color-surface-raised);
  box-shadow: var(--frame-subtle);

  &__fields {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    gap: var(--space-3);

    > :deep(.ui-select) {
      flex: 1 1 9rem;
      min-inline-size: 0;
    }
  }

  &__search {
    flex: 3 1 15rem;
    min-inline-size: 0;
  }

  &__clear {
    flex: 0 0 auto;
    white-space: nowrap;
  }

  &__options {
    padding-block-start: var(--space-3);
    border-block-start: 1px solid var(--color-border-subtle);
  }

  @media (max-width: 36rem) {
    &__search {
      flex-basis: 100%;
    }
  }
}
</style>
