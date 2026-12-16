<script setup lang="ts">
import { useAuth } from "~/features/auth/composables/useAuth";
import { ButtonSize, ButtonVariant } from "~/shared/ui/ui.types";

/**
 * ADR-FE-015 — Landmarks and the skip link live in the layout so every public
 * page inherits them. The public site targets RGAA compliance with no expected
 * exception: nothing here is a gameplay constraint.
 */
const config = useRuntimeConfig();
const { ready, canSignIn, isAuthenticated, user, login, logout } = useAuth();
const authPending = ref(false);
const authError = ref("");

async function changeSession() {
  authPending.value = true;
  authError.value = "";
  try {
    if (isAuthenticated.value) {
      await logout();
    } else {
      await login();
    }
  } catch {
    authError.value = "Could not reach sign-in. Please try again.";
  } finally {
    authPending.value = false;
  }
}
</script>

<template>
  <div class="site-shell">
    <a class="skip-link" href="#main">Skip to main content</a>

    <header class="site-shell__header">
      <div class="layout-container site-shell__bar">
        <NuxtLink to="/" class="site-shell__brand">Project Lantern</NuxtLink>

        <nav class="site-shell__nav" aria-label="Main">
          <NuxtLink to="/leaderboard">Leaderboard</NuxtLink>
          <NuxtLink to="/demo">UI kit</NuxtLink>
        </nav>

        <div class="site-shell__account">
          <span v-if="user?.username" class="site-shell__identity">
            {{ user.username }}
          </span>
          <UiButton
            :variant="
              isAuthenticated ? ButtonVariant.GHOST : ButtonVariant.PRIMARY
            "
            :size="ButtonSize.SM"
            :disabled="!canSignIn"
            :busy="authPending"
            @click="changeSession"
          >
            {{ isAuthenticated ? "Sign out" : "Sign in" }}
          </UiButton>
          <output
            v-if="ready && !canSignIn"
            aria-label="Sign-in availability"
            class="site-shell__identity"
          >
            Sign-in is unavailable.
          </output>
          <output
            v-if="authError"
            aria-label="Session error"
            class="site-shell__identity"
          >
            {{ authError }}
          </output>
        </div>
      </div>
    </header>

    <main id="main" class="site-shell__main layout-container">
      <slot />
    </main>

    <footer class="site-shell__footer">
      <div class="layout-container">
        <p>Redwood Games — Project Lantern</p>
        <!-- Build identity, so a deployed page can be traced to a commit. -->
        <p class="site-shell__build">
          Build {{ config.public.appVersion }} ({{ config.public.commitSha }})
        </p>
      </div>
    </footer>
  </div>
</template>

<style scoped lang="scss">
.site-shell {
  display: flex;
  flex-direction: column;
  min-block-size: 100vh;

  &__header {
    border-block-end: 1px solid var(--color-border-subtle);
    background-color: var(--color-surface-raised);
  }

  &__bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-6);
    min-block-size: 3.5rem;
    padding-block: var(--space-2);
  }

  &__brand {
    font-family: var(--font-family-display);
    font-size: var(--font-size-lg);
    color: var(--color-text-primary);
    text-decoration: none;
  }

  &__nav {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4);
  }

  &__account {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: var(--space-3);
    margin-inline-start: auto;
  }

  &__identity {
    overflow-wrap: anywhere;
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  &__main {
    flex: 1;
    padding-block: var(--space-7);
  }

  &__footer {
    border-block-start: 1px solid var(--color-border-subtle);
    padding-block: var(--space-5);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  &__build {
    font-family: var(--font-family-mono);
  }
}
</style>
