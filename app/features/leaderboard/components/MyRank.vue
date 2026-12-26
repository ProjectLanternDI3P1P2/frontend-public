<script setup lang="ts">
import RankingHeroSprite from "./RankingHeroSprite.vue";
import { useId } from "vue";
import { HERO_CLASS_LABELS } from "../leaderboardRules";
import { formatCount } from "../statisticsRules";
import type { RankingEntry } from "../types";

defineProps<{ heroes: RankingEntry[] }>();

const titleId = useId();
</script>

<template>
  <section class="my-rank" :aria-labelledby="titleId">
    <h2 :id="titleId">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linejoin="round"
        stroke-linecap="round"
      >
        <path
          d="M6 3h12v5a6 6 0 0 1-12 0zM6 5H2v1a6 6 0 0 0 6 6m10-7h4v1a6 6 0 0 1-6 6M12 14v4m-5 3h10l-2-3H9z"
        />
      </svg>
      My Rank
    </h2>
    <ol>
      <li v-for="hero in heroes" :key="hero.heroId" :value="hero.rank">
        <div class="my-rank__hero">
          <RankingHeroSprite
            :class-code="hero.heroClass"
            :visual="hero.visual"
          />
          <strong>{{ hero.heroName }}</strong>
          <span>{{ HERO_CLASS_LABELS[hero.heroClass] ?? hero.heroClass }}</span>
        </div>
        <dl>
          <div>
            <dt>Rank</dt>
            <dd class="my-rank__position">#{{ formatCount(hero.rank) }}</dd>
          </div>
          <div>
            <dt>Score</dt>
            <dd>{{ formatCount(hero.score) }}</dd>
          </div>
          <div>
            <dt>Level</dt>
            <dd>{{ hero.level }}</dd>
          </div>
        </dl>
      </li>
    </ol>
  </section>
</template>

<style scoped lang="scss">
.my-rank {
  h2 {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    font-size: var(--font-size-lg);
    margin-block-end: var(--space-3);
  }

  ol {
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 28rem), 1fr));
    gap: var(--space-3);
  }

  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--space-3);
    padding: var(--space-3) var(--space-4);
    background: var(--color-surface-raised);
    margin: var(--pixel);
    box-shadow: var(--frame-accent);
    overflow-wrap: anywhere;
  }

  &__hero {
    flex: 1 1 9rem;
    display: grid;
    gap: var(--space-1);
  }

  dt,
  span {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
  }

  dl {
    display: flex;
    flex: 1 1 14rem;
    justify-content: space-between;
    gap: var(--space-2);
  }

  dd {
    font-size: var(--font-size-lg);
    font-weight: var(--font-weight-bold);
    font-variant-numeric: tabular-nums;
  }

  &__position {
    color: var(--color-text-highlight);
  }
}
</style>
