<script setup lang="ts">
import { useAuth } from "~/features/auth/composables/useAuth";
import { ButtonSize, ButtonVariant } from "~/shared/ui/ui.types";

/**
 * ADR-FE-015 — Landmarks and the skip link live in the layout so every public
 * page inherits them. The public site targets RGAA compliance with no expected
 * exception: nothing here is a gameplay constraint.
 *
 * A page that draws its own full-width bands sets `fullBleed` in its meta.
 */
const config = useRuntimeConfig();
const route = useRoute();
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
        <NuxtLink to="/" class="site-shell__brand">
          <span class="site-shell__torch" aria-hidden="true" />
          Project Lantern
        </NuxtLink>

        <nav class="site-shell__nav" aria-label="Main">
          <NuxtLink to="/leaderboard">Leaderboard</NuxtLink>
        </nav>

        <div class="site-shell__account">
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
          <span
            v-if="user?.username"
            class="site-shell__identity site-shell__username"
          >
            {{ user.username }}
          </span>
          <UiButton
            v-if="isAuthenticated"
            to="/account"
            :variant="ButtonVariant.GHOST"
            :size="ButtonSize.SM"
          >
            Account
          </UiButton>
          <UiButton
            :variant="ButtonVariant.GHOST"
            :size="ButtonSize.SM"
            :disabled="!canSignIn"
            :busy="authPending"
            @click="changeSession"
          >
            {{ isAuthenticated ? "Sign out" : "Sign in" }}
          </UiButton>
          <UiButton :to="config.public.gameUrl" external :size="ButtonSize.SM">
            Play
          </UiButton>
        </div>
      </div>
    </header>

    <main
      id="main"
      class="site-shell__main"
      :class="
        route.meta.fullBleed
          ? 'site-shell__main--full-bleed'
          : 'layout-container'
      "
    >
      <slot />
    </main>

    <footer class="site-shell__footer">
      <div class="layout-container site-shell__credits">
        <p>Redwood Games — Project Lantern</p>
        <NuxtLink to="/demo">UI kit</NuxtLink>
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
    position: sticky;
    z-index: var(--z-sticky);
    inset-block-start: 0;
    border-block-end: var(--pixel) solid var(--color-border-subtle);
    background-color: var(--color-surface-base);
  }

  &__bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-6);
    min-block-size: 4rem;
    padding-block: var(--space-2);
  }

  &__brand {
    display: inline-flex;
    align-items: center;
    gap: var(--space-2);
    color: var(--color-text-primary);
    font-family: var(--font-family-brand);
    font-size: 1.875rem;
    line-height: 1;
    text-decoration: none;

    &:hover {
      color: var(--color-text-highlight);
    }
  }

  // The wall torch of the dungeon, two screen pixels for one of the art.
  &__torch {
    inline-size: 24px;
    block-size: 48px;
    margin-block: -6px;
    background: url("~/assets/dungeon/objects.png") -276px -132px / 640px 960px;
    image-rendering: pixelated;

    @include bp.motion-safe {
      animation: site-shell-torch 0.7s steps(5) infinite;
    }
  }

  &__nav a {
    display: inline-flex;
    align-items: center;
    min-block-size: 2.75rem;
    color: var(--color-text-muted);
    font-family: var(--font-family-display);
    font-size: 1.25rem;
    text-decoration: none;

    &:hover,
    &.router-link-active {
      color: var(--color-text-highlight);
    }

    &.router-link-active {
      text-decoration: underline;
      text-decoration-thickness: var(--pixel);
      text-underline-offset: 0.4em;
    }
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

    &--full-bleed {
      padding-block: 0;
    }
  }

  &__footer {
    padding-block: var(--space-5);
    background-color: var(--color-surface-sunken);
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  &__credits {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-2) var(--space-5);

    a {
      display: inline-flex;
      align-items: center;
      min-block-size: 2.75rem;
      color: inherit;
    }
  }

  &__build {
    margin-inline-start: auto;
    font-family: var(--font-family-mono);
    font-size: var(--font-size-xs);
  }
}

@keyframes site-shell-torch {
  to {
    background-position-x: -596px;
  }
}

@media (max-width: 40rem) {
  .site-shell {
    &__bar {
      gap: var(--space-1) var(--space-4);
    }

    &__brand {
      font-size: 1.625rem;
    }

    &__account {
      gap: var(--space-2);
    }

    &__username {
      display: none;
    }

    &__nav {
      order: 1;
      inline-size: 100%;
    }
  }
}
</style>
