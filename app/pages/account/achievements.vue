<script setup lang="ts">
import AccountHeroRoster from "~/features/account/components/AccountHeroRoster.vue";
import AccountProgressPage from "~/features/account/components/AccountProgressPage.vue";
import AchievementJournal from "~/features/leaderboard/components/AchievementJournal.vue";

useSeoMeta({ title: "Achievements", robots: "noindex" });
</script>

<template>
  <AccountProgressPage title="Achievements" sign-in-message="Sign in to view your achievements.">
    <AccountHeroRoster v-slot="{ heroId, defaultHeroId, heroOptions, initialRoster, selectHero }">
      <AchievementJournal
        :hero-id="heroId"
        :default-hero-id="defaultHeroId"
        :hero-options="heroOptions"
        :initial-roster="initialRoster"
        @update:hero-id="selectHero"
      />
    </AccountHeroRoster>
  </AccountProgressPage>
</template>
