<script setup lang="ts">
import UiBadge, { BadgeTone } from "~/shared/ui/UiBadge.vue";
import {
  achievementCondition,
  achievementTitle,
  formatRate,
  validRate,
} from "../achievementRules";
import { HERO_CLASS_LABELS } from "../leaderboardRules";
import { formatCount } from "../statisticsRules";
import { HeroClass, type AchievementScope, type HeroAchievement } from "../types";
import RankingDateTime from "./RankingDateTime.vue";

defineProps<{ items: HeroAchievement[]; scope: AchievementScope }>();
const classes = [HeroClass.WARRIOR, HeroClass.MAGE, HeroClass.SHAMAN];
</script>

<template>
  <ul class="achievements__list" role="list" :data-owner="scope">
    <li
      v-for="item in items"
      :key="`${scope}-${item.achievementId}-${item.version}`"
      :class="{ achievements__earned: item.grantedAt }"
    >
      <h2>{{ achievementTitle(item) }}</h2>
      <div v-if="item.heroClass || item.retired" class="achievements__labels">
        <UiBadge v-if="item.heroClass" :tone="BadgeTone.ARCANE" outlined>
          {{ HERO_CLASS_LABELS[item.heroClass] }} only
        </UiBadge>
        <UiBadge v-if="item.retired">Retired</UiBadge>
      </div>
      <p>{{ achievementCondition(item) }}</p>
      <p v-if="item.grantedAt" class="achievements__grant">
        Unlocked <RankingDateTime :value="item.grantedAt" />
      </p>
      <template v-else-if="!item.retired">
        <template v-if="item.complete && item.value != null && Number.isFinite(item.value)">
          <p>Progress {{ formatCount(item.value) }} / {{ formatCount(item.target) }}</p>
          <progress
            v-if="item.target > 0"
            :aria-label="achievementTitle(item)"
            :value="Math.min(item.value, item.target)"
            :max="item.target"
          />
        </template>
        <template v-else>
          <p>Locked</p>
          <progress aria-hidden="true" value="0" max="1" />
        </template>
      </template>
      <dl v-if="item.classProgress != null" class="achievements__classes">
        <div v-for="code in classes" :key="code">
          <dt>{{ HERO_CLASS_LABELS[code] }}</dt>
          <dd v-if="item.classProgress.includes(code)" class="achievements__done">Earned</dd>
          <dd v-else>Remaining</dd>
        </div>
      </dl>
      <p v-if="!item.retired && validRate(item.unlockRate)" class="achievements__rate">
        Unlocked by {{ formatRate(item.unlockRate) }} of {{ scope === "hero" ? "heroes" : "accounts" }}
      </p>
    </li>
  </ul>
</template>

<style scoped lang="scss">
.achievements {
  &__list {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
    gap: var(--space-4);
    padding: 0;
    margin: 0;
    list-style: none;
    li {
      display: grid;
      gap: var(--space-2);
      align-content: start;
      padding: var(--space-4);
      background: var(--color-surface-raised);
      box-shadow: var(--frame-subtle);
      overflow-wrap: anywhere;
      &.achievements__earned {
        position: relative;
        box-shadow: var(--frame-accent);

        &::after {
          content: "";
          position: absolute;
          inset: 0;
          pointer-events: none;
          box-shadow:
            0 0 var(--space-2) var(--pixel) color-mix(in srgb, var(--color-text-highlight) 58%, transparent),
            0 0 var(--space-4) var(--pixel) color-mix(in srgb, var(--color-text-highlight) 38%, transparent);
          opacity: 0.6;

          @include bp.motion-safe {
            animation: achievement-halo 2.6s ease-in-out infinite alternate;
          }
        }
      }
    }
    h2, p, dl, dd {
      margin: 0;
    }
    h2 {
      font-size: var(--font-size-lg);
    }
    progress {
      inline-size: 100%;
      accent-color: var(--color-accent);
    }
    &[data-owner="player"] progress {
      accent-color: var(--color-arcane);
    }
  }
  &__labels {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }
  &__classes {
    background: var(--color-surface-sunken);
    padding: var(--space-2) var(--space-3);
    div {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      column-gap: var(--space-2);
    }
  }
  &__done {
    color: var(--color-success);
  }
  &__rate {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }
  &__grant {
    color: var(--color-text-highlight);
  }
}

@keyframes achievement-halo {
  to {
    opacity: 1;
  }
}
</style>
