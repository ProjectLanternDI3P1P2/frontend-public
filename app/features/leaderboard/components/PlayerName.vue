<script setup lang="ts">
/**
 * The player behind a ranked hero: a link to their public profile when the ranking
 * publishes one, a plain name otherwise.
 */
import { computed } from "vue";
import { displayPlayerName } from "../leaderboardRules";
import { rankingProfilePath } from "../profileRules";
import type { PublicRankingEntry, RankingEntry } from "../types";

const props = defineProps<{
  entry: PublicRankingEntry;
  personalEntry?: RankingEntry;
}>();

const profileLink = computed(() =>
  rankingProfilePath(
    props.personalEntry ?? { profileRef: props.entry.profileRef },
  ),
);
</script>

<template>
  <NuxtLink
    v-if="profileLink"
    :to="profileLink"
    :aria-label="`${entry.playerName?.trim() || 'View profile'} · Player profile for ${entry.heroName}`"
  >
    {{ entry.playerName?.trim() || "View profile" }}
  </NuxtLink>
  <template v-else>{{ displayPlayerName(entry) }}</template>
</template>
