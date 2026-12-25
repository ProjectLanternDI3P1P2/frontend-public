<script setup lang="ts">
useSeoMeta({ robots: "noindex" });

const router = useRouter();

// Nuxt restores the bookmark's query and fragment after hydrating the static page.
onNuxtReady(() => {
  const { path, query, hash } = router.currentRoute.value;
  if (path.replace(/\/$/, "") !== "/leaderboard/statistics") return;
  const achievements = query.section === "achievements" || hash === "#achievement-title";
  return router.replace(achievements ? "/account/achievements" : "/account/statistics");
});
</script>

<template>
  <div>
    <NuxtLink to="/account/statistics">My hero statistics</NuxtLink>
    <NuxtLink to="/account/achievements">Achievements</NuxtLink>
  </div>
</template>
