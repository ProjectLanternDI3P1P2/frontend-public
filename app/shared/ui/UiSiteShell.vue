<script setup lang="ts">
defineProps<{
  fullBleed?: boolean;
  holdContent?: boolean;
}>();
</script>

<template>
  <div class="site-shell">
    <a class="skip-link" href="#main">Skip to main content</a>
    <slot name="navigation" />

    <main
      id="main"
      class="site-shell__main"
      :class="fullBleed ? 'site-shell__main--full-bleed' : 'layout-container'"
    >
      <div v-show="!holdContent" class="site-shell__page">
        <slot />
      </div>
      <p
        v-if="holdContent"
        data-testid="auth-loading"
        class="site-shell__loading"
        role="status"
      >
        Checking session…
      </p>
    </main>
  </div>
</template>

<style scoped lang="scss">
.site-shell {
  display: flex;
  min-block-size: 100vh;
  flex-direction: column;

  &__main {
    flex: 1;
    min-block-size: 0;
    padding-block: var(--space-7);

    &--full-bleed {
      display: flex;
      flex-direction: column;
      padding-block: 0;
    }
  }

  &__page {
    display: contents;
  }

  &__loading {
    margin: var(--space-8) auto;
    color: var(--color-text-muted);
    text-align: center;
  }
}
</style>
