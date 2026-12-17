<script setup lang="ts">
import { computed } from "vue";
import { useAuth } from "~/features/auth/composables/useAuth";
import PlayerProfileView from "~/features/leaderboard/components/PlayerProfileView.vue";

const route = useRoute();
const { ready, user } = useAuth();
const playerId = computed(() => String(route.params.playerId));
const initialHero = computed(() =>
  typeof route.query.heroId === "string" ? route.query.heroId : "",
);

useSeoMeta({ title: "Player profile · Project Lantern", robots: "noindex" });
</script>

<template>
  <div class="profile-page">
    <NuxtLink to="/leaderboard">Back to leaderboard</NuxtLink>
    <PlayerProfileView
      v-if="user"
      :key="JSON.stringify([user.id, playerId, initialHero])"
      :player-id="playerId"
      :initial-hero="initialHero"
    />
    <p v-else-if="ready">Sign in to view player profiles and run history.</p>
    <output v-else aria-label="Session status">Checking your session…</output>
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
