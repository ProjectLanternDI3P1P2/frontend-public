<script setup lang="ts">
import { profilePath } from "../profileRules";
import type { RankingRun } from "../types";

defineProps<{ run: RankingRun }>();
</script>

<template>
  <span class="run-party">
    <template v-if="run.partySize === 1">Solo</template>
    <template v-else-if="run.partySize && run.partySize > 1">
      Group of {{ run.partySize }}
      <span v-if="run.teammates?.length">(<template v-for="(mate, index) in run.teammates" :key="mate.publicHandle">
          {{ index > 0 ? ", " : "" }}<NuxtLink :to="profilePath(mate.publicHandle)">{{ mate.heroName }}</NuxtLink>
        </template>)</span>
    </template>
    <template v-else>Party unknown</template>
  </span>
</template>

<style scoped>
.run-party {
  overflow-wrap: anywhere;
  color: var(--color-text-muted);
  font-size: var(--font-size-sm);
}
</style>
