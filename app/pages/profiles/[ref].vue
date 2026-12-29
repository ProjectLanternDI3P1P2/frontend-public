<script setup lang="ts">
import { computed } from "vue";
import { useLeaderboardApi } from "~/features/leaderboard/api/leaderboardApi";
import LeaderboardLoadState from "~/features/leaderboard/components/LeaderboardLoadState.vue";
import PlayerProfileView from "~/features/leaderboard/components/PlayerProfileView.vue";
import { GENERIC_LOAD_ERROR } from "~/features/leaderboard/composables/loadError";
import {
  parseProfileQuery,
  profilePath,
  profileQueryParams,
  validProfileRef,
} from "~/features/leaderboard/profileRules";
import type { PlayerProfile, ProfileQuery } from "~/features/leaderboard/types";
import { GatewayError } from "~/shared/utils/gateway";

definePageMeta({ key: (route) => route.path });

const route = useRoute();
const reference = String(route.params.ref);
const query = computed(() => parseProfileQuery(route.query));
const api = useLeaderboardApi();
const { siteUrl } = useRuntimeConfig().public;
const { data, status, refresh } = await useAsyncData(
  () => JSON.stringify(["public-profile", reference, query.value]),
  async (_app, { signal }) => {
    if (!validProfileRef(reference)) return { code: 404, profile: null };
    try {
      const profile = await api.getPlayerProfile(
        reference,
        query.value,
        signal,
      );
      return { code: 200, profile };
    } catch (cause) {
      const missing = cause instanceof GatewayError && cause.status === 404;
      return { code: missing ? 404 : 503, profile: null };
    }
  },
);

if (import.meta.server) {
  const event = useRequestEvent()!;
  setResponseStatus(event, data.value?.code ?? 503);
}

// Canonical links only use a handle returned by the public profile endpoint.
const handle = data.value?.profile?.publicHandle;
if (handle && validProfileRef(handle) && reference !== handle.toLowerCase()) {
  await navigateTo(
    { path: profilePath(handle), query: profileQueryParams(query.value) },
    { replace: true, redirectCode: 302 },
  );
}

const loading = computed(() => status.value === "pending");
const profile = computed<PlayerProfile | null>((previous) =>
  loading.value ? (previous ?? null) : (data.value?.profile ?? null),
);
const missing = computed(() => data.value?.code === 404);
const title = computed(() => {
  if (profile.value) return `${profile.value.displayName} — player profile`;
  return missing.value ? "Player not found" : "Player profile unavailable";
});
const canonical = computed(() => {
  const ref = profile.value?.publicHandle;
  return ref ? siteUrl + profilePath(ref) : undefined;
});
const description = computed(() => {
  const current = profile.value;
  if (!current) return undefined;
  const ng = current.newGamePlusLevel;
  const tier = ng == null ? "" : ` (New Game+ ${ng})`;
  return `${current.displayName}${tier}, ${current.heroes.length} heroes. View ranks, victories and run history.`;
});
useSeoMeta({
  title,
  description,
  robots: () =>
    canonical.value && !profile.value?.isDemo ? "index,follow" : "noindex",
  ogTitle: title,
  ogDescription: description,
  ogType: "profile",
  ogUrl: canonical,
});
useHead({
  link: () =>
    canonical.value ? [{ rel: "canonical", href: canonical.value }] : [],
  script: () =>
    canonical.value && profile.value
      ? [
          jsonLdScript({
            "@type": "BreadcrumbList",
            itemListElement: [
              {
                "@type": "ListItem",
                position: 1,
                name: "Leaderboard",
                item: `${siteUrl}/leaderboard`,
              },
              {
                "@type": "ListItem",
                position: 2,
                name: profile.value.displayName,
                item: canonical.value,
              },
            ],
          }),
        ]
      : [],
});

function change(filters: ProfileQuery) {
  return navigateTo({ query: profileQueryParams(filters) }, { replace: true });
}
</script>

<template>
  <div class="profile-page">
    <NuxtLink to="/leaderboard">Back to leaderboard</NuxtLink>
    <PlayerProfileView
      v-if="profile"
      :profile="profile"
      :query="query"
      :loading="loading"
      @change="change"
    />
    <template v-else-if="missing">
      <h1>Player not found</h1>
      <p>This player or hero is no longer available.</p>
      <NuxtLink v-if="query.heroId" :to="route.path">View all heroes</NuxtLink>
    </template>
    <h1 v-else-if="!loading">Player profile unavailable</h1>
    <LeaderboardLoadState
      :loading="loading"
      :failed="!loading && !missing && !profile"
      :error="GENERIC_LOAD_ERROR"
      :loading-label="profile ? 'Loading runs…' : 'Loading player profile…'"
      error-title="Could not load this profile"
      @retry="refresh()"
    />
  </div>
</template>

<style scoped lang="scss">
.profile-page {
  display: grid;
  gap: var(--space-4);
  grid-template-columns: minmax(0, 1fr);

  > a {
    justify-self: start;
  }
}
</style>
