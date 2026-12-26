<script setup lang="ts">
import { useAuth } from "~/features/auth/composables/useAuth";

defineProps<{ title: string; signInMessage: string }>();
const { ready, user } = useAuth();
</script>

<template>
  <div class="account-progress">
    <h1>{{ title }}</h1>
    <div v-if="ready && user" :key="user.id" class="account-progress__content">
      <slot />
    </div>
    <p v-else-if="ready" class="account-progress__status">{{ signInMessage }}</p>
    <output v-else class="account-progress__status" aria-label="Session status">
      Checking your session…
    </output>
  </div>
</template>

<style scoped lang="scss">
.account-progress {
  display: grid;
  gap: var(--space-5);
  min-inline-size: 0;

  &__content {
    display: grid;
    gap: var(--space-4);
    min-inline-size: 0;
  }

  h1, &__status {
    margin: 0;
  }

  &__status {
    color: var(--color-text-muted);
  }
}
</style>
