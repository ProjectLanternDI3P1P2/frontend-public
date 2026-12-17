<script setup lang="ts">
/**
 * Landing route, statically generated (ADR-FE-003 default).
 *
 * `app/pages/` is intentionally almost empty: pages belong to the squads that
 * own the corresponding feature. This file exists so the router has an entry
 * point and so the prerendering path is exercised by the build.
 *
 * Every route added here must also declare its rendering mode in
 * `nuxt.config.ts` → `routeRules` and justify it in `docs/rendering-modes.md`.
 */
useHead({ title: "Public site" });

// The game client is another application, so this is a plain link that leaves
// the public site, never a client-side route.
const gameUrl = useRuntimeConfig().public.gameUrl;
</script>

<template>
  <div class="home">
    <h1>Project Lantern — public site</h1>
    <p>
      Architecture skeleton. Routes are added by the squad that owns the
      corresponding feature, with their rendering mode declared and justified.
    </p>
    <a class="home__play" :href="gameUrl">Play the game</a>
  </div>
</template>

<style scoped lang="scss">
.home {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-4);

  p {
    max-inline-size: 60ch;
    color: var(--color-text-muted);
  }

  // A navigation, so a link styled like the primary button (ADR-FE-015).
  &__play {
    display: inline-flex;
    align-items: center;
    min-block-size: 3.25rem;
    padding: var(--space-3) var(--space-6);
    border: 1px solid var(--color-accent-strong);
    border-radius: var(--radius-sm);
    box-shadow: var(--shadow-inset);
    background-color: var(--color-accent);
    color: var(--color-text-inverse);
    font-family: var(--font-family-display);
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-medium);
    letter-spacing: 0.035em;
    text-decoration: none;

    &:hover {
      background-color: var(--color-accent-strong);
      color: var(--color-text-inverse);
    }

    @media (prefers-reduced-motion: no-preference) {
      transition: background-color var(--duration-fast) var(--easing-standard);
    }
  }
}
</style>
