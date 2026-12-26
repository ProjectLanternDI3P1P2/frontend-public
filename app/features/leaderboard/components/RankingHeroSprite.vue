<script setup lang="ts">
import { computed } from "vue";
import atlasUrl from "~/assets/heroes/portrait-atlas.webp";
import { heroGear, heroJewels } from "../hero-look/equipmentLook";
import {
  HERO_SLOTS,
  heroCombatPieces,
  heroSheetPath,
  type HeroClassCode,
} from "../hero-look/heroLook";
import atlas from "../hero-look/portrait-atlas.json";
import type { RankingHeroVisual } from "../types";

const props = withDefaults(
  defineProps<{
    classCode: string;
    visual?: RankingHeroVisual | null;
    facing?: keyof typeof atlas.facingOffsets;
  }>(),
  { facing: "south", visual: null },
);

const jewels = computed(() => heroJewels(props.visual?.equipment));

// On side views the off-hand sits behind the body.
const sideSlots = ["shield", "body", "outfit", "hair", "hat", "weapon"] as const;
const pieces: Record<string, number[]> = atlas.pieces;
const layers = computed(() => {
  const equipped = heroCombatPieces(
    props.classCode.toLowerCase() as HeroClassCode,
    props.visual?.appearance,
    heroGear(props.visual?.equipment),
  );
  const slots = props.facing === "south" ? HERO_SLOTS : sideSlots;
  const offset = atlas.facingOffsets[props.facing];
  return slots.flatMap((slot) => {
    const piece = equipped.find((layer) => layer.slot === slot)?.piece;
    const cell = piece && pieces[heroSheetPath("pONE2", slot, piece)];
    if (!cell) return [];
    const [column = 0, row = 0] = cell;
    return [
      {
        slot,
        position: `${(column * 100) / (atlas.columns - 1)}% ${((row + offset) * 100) / (atlas.rows - 1)}%`,
      },
    ];
  });
});
</script>

<template>
  <span class="ranking-hero-sprite" aria-hidden="true">
    <span
      v-for="{ slot, position } in layers"
      :key="slot"
      class="ranking-hero-sprite__layer"
      :data-slot="slot"
      :style="{
        backgroundImage: `url(${atlasUrl})`,
        backgroundPosition: position,
        backgroundSize: `${atlas.columns * 100}% ${atlas.rows * 100}%`,
      }"
    />
    <span
      v-for="(tone, index) in jewels"
      :key="index"
      class="ranking-hero-sprite__glint"
      :style="{ '--glint': `var(--color-rarity-${tone})`, '--index': index }"
    />
  </span>
</template>

<style scoped lang="scss">
.ranking-hero-sprite {
  position: relative;
  display: inline-block;
  flex: none;
  inline-size: var(--hero-portrait-width, 3rem);
  aspect-ratio: 48 / 40;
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
