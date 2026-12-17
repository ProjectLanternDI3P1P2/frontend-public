<script setup lang="ts">
import { ref, watch } from "vue";
import { useAuth } from "~/features/auth/composables/useAuth";
import { useLeaderboardApi } from "~/features/leaderboard/api/leaderboardApi";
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
const { ready, user } = useAuth();
const api = useLeaderboardApi({ authenticated: true });
const failed = ref(false);
const attempt = ref(0);
const redirect = (reference: string) =>
  navigateTo(
    {
      path: profilePath(reference),
      query: profileQueryParams(parseProfileQuery(route.query)),
    },
    { replace: true, redirectCode: 302 },
  );

if (playerId !== "me") {
  if (validProfileRef(playerId)) await redirect(playerId);
  else if (import.meta.server) setResponseStatus(useRequestEvent()!, 404);
} else if (import.meta.client) {
  // Resolve the private alias only in the signed-in browser, never in the SSR payload.
  watch(
    [user, attempt],
    async ([viewer], _previous, onCleanup) => {
      failed.value = false;
      if (!viewer) return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      try {
        const reference = await api.getOwnProfileRef(controller.signal);
        if (controller.signal.aborted) return;
        if (reference && validProfileRef(reference)) await redirect(reference);
        else failed.value = true;
      } catch {
        if (!controller.signal.aborted) failed.value = true;
      }
    },
    { immediate: true },
  );
}
</script>

<template>
  <div>
    <NuxtLink to="/leaderboard">Back to leaderboard</NuxtLink>
    <h1 v-if="playerId !== 'me'">Player not found</h1>
    <template v-else>
      <h1>My profile</h1>
      <template v-if="failed">
        <p role="alert">Your profile could not be loaded.</p>
        <UiButton @click="attempt++">Retry</UiButton>
      </template>
      <p v-else-if="ready && !user">Sign in to find your profile.</p>
      <output v-else aria-label="Profile status">Opening profile…</output>
    </template>
  </div>
</template>
