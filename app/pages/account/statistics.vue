<script setup lang="ts">
import AccountHeroRoster from "~/features/account/components/AccountHeroRoster.vue";
import AccountProgressPage from "~/features/account/components/AccountProgressPage.vue";
import HeroStatisticsExplorer from "~/features/leaderboard/components/HeroStatisticsExplorer.vue";

useSeoMeta({ title: "My hero statistics", robots: "noindex" });
</script>

<template>
  <AccountProgressPage title="My hero statistics" sign-in-message="Sign in to view your hero statistics.">
    <AccountHeroRoster v-slot="{ heroId, defaultHeroId, heroOptions, empty, selectHero }">
      <HeroStatisticsExplorer
        v-if="heroId"
        :hero-id="heroId"
        :default-hero-id="defaultHeroId"
        :hero-options="heroOptions"
        @update:hero-id="selectHero"
      />
      <p v-else-if="empty">Create a hero in the game to see their statistics here.</p>
    </AccountHeroRoster>
  </AccountProgressPage>
</template>
