<script setup lang="ts">
import {
  parseProfileQuery,
  profilePath,
  profileQueryParams,
  validProfileRef,
} from "~/features/leaderboard/profileRules";

definePageMeta({ key: (route) => route.path });
useSeoMeta({ title: "Player profile", robots: "noindex" });

const route = useRoute();
const playerId = String(route.params.playerId);
if (playerId === "me" || validProfileRef(playerId)) {
  await navigateTo(
    {
      path: playerId === "me" ? "/account" : profilePath(playerId),
      query: profileQueryParams(parseProfileQuery(route.query)),
    },
    { replace: true, redirectCode: 302 },
  );

} else if (import.meta.server) {
  setResponseStatus(useRequestEvent()!, 404);
}
</script>

<template>
  <div>
    <NuxtLink to="/leaderboard">Back to leaderboard</NuxtLink>
    <h1>Player not found</h1>
  </div>
</template>
