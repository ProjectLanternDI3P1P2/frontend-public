<script setup lang="ts">
import { useAuth } from "~/features/auth/composables/useAuth";

const { user } = useAuth();
</script>

<template>
  <div class="account">
    <nav v-if="user" aria-label="Account" class="account__nav">
      <NuxtLink to="/account">My profile</NuxtLink>
      <NuxtLink to="/account/statistics">My hero statistics</NuxtLink>
      <NuxtLink to="/account/achievements">Achievements</NuxtLink>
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

    a {
      display: inline-flex;
      align-items: center;
      min-block-size: 2.75rem;
      padding-inline: var(--space-3);
      color: var(--color-text-muted);
      text-decoration: none;

      &:hover, &[aria-current="page"] {
        color: var(--color-text-highlight);
        background: var(--color-surface-raised);
      }

      &[aria-current="page"] {
        box-shadow: inset 0 calc(-1 * var(--pixel)) var(--color-accent);
      }
    }
  }
}
</style>
