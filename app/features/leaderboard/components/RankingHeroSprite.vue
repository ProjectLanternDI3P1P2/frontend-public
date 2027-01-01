<script setup lang="ts">
import { computed } from "vue";
import atlasUrl from "~/assets/heroes/portrait-atlas.webp";
import { heroGear, heroJewels } from "../hero-look/equipmentLook";
import {
  heroCombatPieces,
  heroCombatPage,
  heroSheetPath,
  shieldShift,
  type HeroClassCode,
} from "../hero-look/heroLook";
import atlas from "../hero-look/portrait-atlas.json";
import type { RankingHeroVisual } from "../types";

const props = withDefaults(
  defineProps<{
    classCode: string;
    visual?: RankingHeroVisual | null;
    pose?: keyof typeof atlas.poseOffsets;
  }>(),
  { pose: "guard", visual: null },
);

const jewels = computed(() => heroJewels(props.visual?.equipment));

const pieces: Record<string, number[]> = atlas.pieces;
const layers = computed(() => {
  const offset = atlas.poseOffsets[props.pose];
  const gear = heroGear(props.visual?.equipment);
  const page = heroCombatPage(gear);
  const equipped = heroCombatPieces(
    props.classCode.toLowerCase() as HeroClassCode,
    props.visual?.appearance,
    gear,
  );
  return equipped.flatMap(({ slot, piece }) => {
    const cell = pieces[heroSheetPath(page, slot, piece)];
    if (!cell) return [];
    const [column = 0, row = 0] = cell;
    return [
      {
        slot,
        shift: slot === "shield" ? shieldShift(page, "south", piece) : 0,
        position: `${(column * 100) / (atlas.columns - 1)}% ${((row + (page === "pBOW2" && slot === "shield" ? 0 : offset)) * 100) / (atlas.rows - 1)}%`,
      },
    ];
  });
});
</script>

<template>
  <span class="ranking-hero-sprite" aria-hidden="true">
    <span
      v-for="{ slot, position, shift } in layers"
      :key="slot"
      class="ranking-hero-sprite__layer"
      :data-slot="slot"
      :style="{
        translate: shift ? `${(shift * 100) / 48}% 0` : undefined,
        backgroundImage: `url(${atlasUrl})`,
        backgroundPosition: position,
        backgroundSize: `${atlas.columns * 100}% ${atlas.rows * 100}%`,
      }"
    />
    <span
      v-for="(tone, index) in jewels"
      :key="index"
      class="ranking-hero-sprite__glint"
      :style="{ '--glint': tone, '--index': index }"
    />
  </span>
</template>

<style scoped lang="scss">
.ranking-hero-sprite {
  position: relative;
  display: inline-block;
  flex: none;
  inline-size: var(--hero-portrait-width, 3rem);
  aspect-ratio: 1;
  image-rendering: pixelated;

  &__glint {
    position: absolute;
    inset-block-start: calc(62.5% + 8% * var(--index));
    inset-inline-start: calc(38% + 12% * var(--index));
    inline-size: 5%;
    aspect-ratio: 1;
    background:
      linear-gradient(var(--glint) 0 0) 50% / 100% 33.4% no-repeat,
      linear-gradient(var(--glint) 0 0) 50% / 33.4% 100% no-repeat;
  }

  &__layer {
    position: absolute;
    inset: 0;
    background-repeat: no-repeat;
  }
}
</style>
