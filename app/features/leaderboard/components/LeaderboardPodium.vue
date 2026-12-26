<script setup lang="ts">
/**
 * The first three heroes of the ranking, standing on the steps: the first in the middle
 * and the highest, the second on its left, the third on its right. Read in order, 1 to 3:
 * only the drawing places them.
 */
import { computed, ref, useId, watch } from "vue";
import UiBadge, { BadgeSize, BadgeTone } from "~/shared/ui/UiBadge.vue";
import { HERO_CLASS_LABELS } from "../leaderboardRules";
import { displayMetric, medalLabel } from "../rankingViewRules";
import {
  RankingSort,
  type PublicRankingEntry,
  type RankingEntry,
  type RankingHeroVisual,
  type RankingPeriod,
  type RankingStatistic,
} from "../types";
import PlayerName from "./PlayerName.vue";
import RankingDateTime from "./RankingDateTime.vue";
import RankingRowDetail from "./RankingRowDetail.vue";
import RankingHeroSprite from "./RankingHeroSprite.vue";
import RankingTrend from "./RankingTrend.vue";

const props = defineProps<{
  entries: PublicRankingEntry[];
  visuals: ReadonlyMap<string, RankingHeroVisual>;
  personalEntries: RankingEntry[];
  sort: string;
  catalogue: RankingStatistic[];
  period: RankingPeriod;
}>();

const metricLabel = computed(
  () =>
    props.catalogue.find(({ key }) => key === props.sort)?.label ??
    (props.sort === RankingSort.SCORE ? "Score" : props.sort),
);
const heroes = computed(() =>
  props.entries.map((entry) => ({
    entry,
    personal: props.personalEntries.find(
      ({ heroId }) => heroId === entry.heroId,
    ),
  })),
);

const list = ref<HTMLElement | null>(null);
const detailId = useId();
const expandedHeroId = ref<string | null>(null);
const expanded = computed(
  () =>
    heroes.value.find(({ entry }) => entry.heroId === expandedHeroId.value)
      ?.personal ?? null,
);
watch(
  () => props.entries,
  () => {
    expandedHeroId.value = null;
  },
);

function toggle(heroId: string): void {
  expandedHeroId.value = expandedHeroId.value === heroId ? null : heroId;
}

function focusHero(heroId: string): void {
  const toggles =
    list.value?.querySelectorAll<HTMLButtonElement>("[data-hero-id]");
  [...(toggles ?? [])]
    .find((button) => button.dataset.heroId === heroId)
    ?.focus();
}

defineExpose({ focusHero });
</script>

<template>
  <section class="podium" aria-label="Podium">
    <ol ref="list" class="podium__steps">
      <li
        v-for="({ entry, personal }, index) in heroes"
        :key="entry.heroId"
        class="podium__place"
        :class="`podium__place--${index + 1}`"
      >
        <div class="podium__figure">
          <div class="podium__portrait">
            <RankingHeroSprite
              class="podium__hero"
              :class-code="entry.heroClass"
              :visual="visuals.get(entry.heroId) ?? entry.visual"
              :facing="index === 2 ? 'west' : 'east'"
            />
          </div>
          <span class="podium__step">
            {{ entry.rank }}
            <span class="visually-hidden">{{ medalLabel(entry.rank) }}</span>
          </span>
        </div>
        <div class="podium__caption">
          <strong class="podium__name">
            <button
              v-if="personal"
              type="button"
              class="podium__toggle"
              :data-hero-id="entry.heroId"
              :aria-expanded="expandedHeroId === entry.heroId"
              :aria-controls="
                expandedHeroId === entry.heroId ? detailId : undefined
              "
              @click="toggle(entry.heroId)"
            >
              {{ entry.heroName }}
            </button>
            <template v-else>{{ entry.heroName }}</template>
          </strong>
          <UiBadge
            v-if="personal?.playerId === 'me'"
            :tone="BadgeTone.SUCCESS"
            :size="BadgeSize.SM"
          >
            You
          </UiBadge>
          <span class="podium__facts">
            <PlayerName :entry="entry" :personal-entry="personal" />,
            {{ HERO_CLASS_LABELS[entry.heroClass] ?? entry.heroClass }} level
            {{ entry.level }}
          </span>
          <span class="podium__metric">
            <RankingDateTime
              v-if="sort === RankingSort.LAST_ACTIVITY"
              :value="entry.lastActivityAt"
              fallback="No activity"
            />
            <b v-else>{{ displayMetric(entry, sort) }}</b>
            {{ metricLabel }}
            <RankingTrend
              :delta="entry.rankDelta"
              :is-new="entry.isNew"
              :period="period"
            />
          </span>
        </div>
      </li>
    </ol>
    <div v-if="expanded" :id="detailId" class="podium__detail">
      <RankingRowDetail :period="period" :entry="expanded" />
    </div>
  </section>
</template>

<style scoped lang="scss">
.podium {
  --u: 2px; // One pixel of the art.

  @include bp.from("sm") {
    --u: 3px;
  }

  @include bp.from("lg") {
    --u: 4px;
  }

  margin: var(--pixel);
  background: var(--color-surface-raised);
  box-shadow: var(--frame-subtle);

  // Two rows shared by the three places: the hall, then what is written under it.
  &__steps {
    // Not `none`: Safari would stop announcing the list.
    list-style-type: "";
    margin: 0;
    padding: 0;
    display: grid;
    grid-template: auto auto / repeat(3, minmax(0, 1fr));

    &::before {
      grid-area: 1 / 1 / 2 / -1;
      background:
        radial-gradient(
          ellipse calc(120 * var(--u)) calc(86 * var(--u)) at 50%
            calc(100% - 46 * var(--u)),
          transparent 50%,
          rgb(16 13 20 / 26%) 50% 72%,
          rgb(16 13 20 / 46%) 72% 100%,
          rgb(16 13 20 / 62%) 100%
        ),
        url("~/assets/dungeon/floor.png") 50% calc(100% + 48 * var(--u)) /
          calc(64 * var(--u)) repeat-x,
        url("~/assets/dungeon/wall.png") 50% calc(100% - 16 * var(--u)) /
          calc(96 * var(--u));
      content: "";
      image-rendering: pixelated;
    }
  }

  &__place {
    --medal: var(--color-rarity-rare);
    --step: 36;

    display: grid;
    grid-row: 1 / span 2;
    grid-template-rows: subgrid;

    &--1 {
      grid-column: 2;
    }

    &--2 {
      --medal: var(--color-rarity-common);
      --step: 24;

      grid-column: 1;
    }

    &--3 {
      --medal: var(--color-rarity-legendary);
      --step: 14;

      grid-column: 3;
    }
  }

  &__figure {
    display: grid;
    align-content: end;
    justify-items: center;
    padding-block: calc(4 * var(--u)) calc(6 * var(--u));
    overflow: hidden;
  }

  &__portrait {
    // Both feet meet the step at row 36 of the portrait crop.
    position: relative;
    inline-size: min(100%, calc(48 * var(--u)));
    aspect-ratio: 48 / 36;

    &::before {
      position: absolute;
      z-index: var(--z-content);
      inset-block-start: 100%;
      inset-inline-start: 50%;
      inline-size: 42%;
      aspect-ratio: 7;
      translate: -50% -33%;
      background: rgb(16 13 20 / 30%);
      clip-path: polygon(
        20% 0, 80% 0, 80% 33%, 100% 33%, 100% 67%, 80% 67%,
        80% 100%, 20% 100%, 20% 67%, 0 67%, 0 33%, 20% 33%
      );
      content: "";
      pointer-events: none;
    }
  }

  &__portrait &__hero {
    --hero-portrait-width: 100%;

    position: absolute;
    z-index: calc(var(--z-content) + 1);
    inset-block-start: 0;
    inset-inline: 0;
  }

  // A block of the dungeon's stone under a slab of the medal's metal.
  &__step {
    display: grid;
    inline-size: min(100%, calc(52 * var(--u)));
    block-size: calc((var(--step) + 8) * var(--u));
    place-items: end center;
    padding-block-end: calc(2 * var(--u));
    background:
      linear-gradient(rgb(255 255 255 / 45%) 0 0) 0 0 / 100% var(--u) no-repeat,
      linear-gradient(var(--medal) 0 0) 0 0 / 100% calc(6 * var(--u)) no-repeat,
      linear-gradient(rgb(16 13 20 / 60%) 0 0) 0 calc(6 * var(--u)) / 100%
        calc(2 * var(--u)) no-repeat,
      linear-gradient(rgb(16 13 20 / 18%) 0 0),
      url("~/assets/dungeon/wall.png") 50% 100% / calc(96 * var(--u));
    box-shadow:
      calc(-1 * var(--u)) 0 var(--color-surface-sunken),
      var(--u) 0 var(--color-surface-sunken);
    color: var(--medal);
    font-family: var(--font-family-display);
    font-size: calc(14 * var(--u));
    line-height: 0.62;
    image-rendering: pixelated;
    text-shadow: var(--u) var(--u) var(--color-surface-sunken);
  }

  &__caption {
    display: grid;
    align-content: start;
    justify-items: center;
    gap: var(--space-1);
    padding: var(--space-4) var(--space-2);
    text-align: center;
  }

  &__name {
    max-inline-size: 100%;
    font-family: var(--font-family-display);
    font-size: 1.25rem;
    font-weight: var(--font-weight-regular);
    line-height: 1.05;
    overflow-wrap: anywhere;

    @include bp.from("md") {
      font-size: var(--font-size-lg);
    }
  }

  &__place--1 &__name {
    color: var(--medal);

    @include bp.from("md") {
      font-size: var(--font-size-xl);
    }
  }

  &__toggle {
    min-block-size: 2rem;
    border: 0;
    padding: 0;
    background: transparent;
    color: inherit;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    cursor: pointer;
  }

  &__facts {
    color: var(--color-text-muted);
    font-size: var(--font-size-sm);
    line-height: 1.35;
  }

  &__metric {
    font-size: var(--font-size-sm);

    b {
      color: var(--color-text-highlight);
      font-family: var(--font-family-display);
      font-size: 1.25rem;
      font-variant-numeric: tabular-nums;
      font-weight: var(--font-weight-regular);
    }
  }

  &__detail {
    padding: var(--space-4) var(--space-5);
    background: var(--color-surface-sunken);
  }
}
</style>
