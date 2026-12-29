<script setup lang="ts">
/** Any address no other page answers: a readable page, still a 404 for crawlers. */
useSeoMeta({ title: "Page not found", robots: "noindex" });
if (import.meta.server) setResponseStatus(useRequestEvent()!, 404);
</script>

<template>
  <div class="not-found">
    <h1>This corridor leads nowhere</h1>
    <p>The page you asked for does not exist, or no longer does.</p>
    <p>
      Go back to the <NuxtLink to="/">home page</NuxtLink>, learn
      <NuxtLink to="/how-to-play">how to play</NuxtLink> or see the
      <NuxtLink to="/leaderboard">leaderboard</NuxtLink>.
    </p>
  </div>
</template>

<style scoped lang="scss">
.not-found {
  display: grid;
  gap: var(--space-4);
}
</style>
