<script setup lang="ts">
import { useAuth } from "~/features/auth/composables/useAuth";

const { user } = useAuth();
</script>

<template>
  <div class="account">
    <nav v-if="user" aria-label="Account" class="account__nav">
      <NuxtLink class="navigation-link" to="/account">My profile</NuxtLink>
      <NuxtLink class="navigation-link" to="/account/statistics"
        >My hero statistics</NuxtLink
      >
      <NuxtLink class="navigation-link" to="/account/achievements"
        >Achievements</NuxtLink
      >
    </nav>
    <NuxtPage />
  </div>
</template>

<style scoped lang="scss">
.account {
  --hero-anchor-offset: calc(var(--space-9) + var(--space-7));
  display: grid;
  gap: var(--space-5);
  min-inline-size: 0;

  @include bp.from("lg") {
    --hero-anchor-offset: calc(var(--space-8) + var(--space-4));
  }

  &__nav {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    border-block-end: 1px solid var(--color-border-subtle);
  }
}
</style>
