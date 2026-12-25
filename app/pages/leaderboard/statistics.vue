<script setup lang="ts">
import { onMounted } from "vue";

useSeoMeta({ robots: "noindex" });

onMounted(() => {
  const { searchParams, hash } = new URL(window.location.href);
  const achievements = searchParams.get("section") === "achievements" || hash === "#achievement-title";
  return navigateTo(achievements ? "/account/achievements" : "/account/statistics", { replace: true });
});
</script>

<template>
  <div>
    <NuxtLink to="/account/statistics">My hero statistics</NuxtLink>
    <NuxtLink to="/account/achievements">Achievements</NuxtLink>
  </div>
</template>
