<script setup lang="ts">
import { useAuth } from "~/features/auth/composables/useAuth";
import { ButtonSize, ButtonVariant, NoticeTone } from "~/shared/ui/ui.types";

useSeoMeta({ title: "Sign in", robots: "noindex" });

const { ready, canSignIn, login, register } = useAuth();
const pending = ref<"login" | "register" | null>(null);
const error = ref("");

async function start(action: "login" | "register") {
  pending.value = action;
  error.value = "";
  try {
    await (action === "login" ? login() : register());
  } catch {
    error.value = "Could not reach sign-in. Please try again.";
  } finally {
    pending.value = null;
  }
}
</script>

<template>
  <UiPanel class="auth-page">
    <div class="auth-page__actions">
      <h1>Sign in to Project Lantern</h1>
      <UiNotice v-if="error" :tone="NoticeTone.DANGER">{{ error }}</UiNotice>
      <UiNotice v-else-if="ready && !canSignIn">Sign-in is unavailable.</UiNotice>
      <UiButton
        :size="ButtonSize.LG"
        :disabled="!canSignIn || pending !== null"
        :busy="pending === 'login'"
        @click="start('login')"
      >
        Sign in
      </UiButton>
      <UiButton
        :size="ButtonSize.LG"
        :variant="ButtonVariant.SECONDARY"
        :disabled="!canSignIn || pending !== null"
        :busy="pending === 'register'"
        @click="start('register')"
      >
        Create an account
      </UiButton>
    </div>
  </UiPanel>
</template>

<style scoped lang="scss">
.auth-page {
  max-inline-size: 30rem;
  margin-inline: auto;

  &__actions {
    display: grid;
    gap: var(--space-3);
  }
}
</style>
