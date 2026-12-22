<script setup lang="ts">
/**
 * The first thing a visitor sees: a room of the dungeon, dark but for the torches and the
 * hero's lantern. Drawn with the game's own sheets on a canvas of source pixels that CSS
 * enlarges. `lanternRoom.ts` holds the rules; this file draws and listens.
 *
 * ADR-FE-015: the room is a bonus. Nothing is said or reached here only, it can be played
 * with the keyboard or a pointer, and under `prefers-reduced-motion` nothing moves unless
 * the visitor moves it.
 */
import atlasUrl from "~/assets/dungeon/atlas-violet.png";
import heroUrl from "~/assets/dungeon/hero-warrior.webp";
import objectsUrl from "~/assets/dungeon/objects.png";
import propsUrl from "~/assets/dungeon/props.png";
import {
  findPath,
  isAdjacent,
  isWalkable,
  ROOM as room,
  sameTile,
  type Tile,
} from "../lanternRoom";

const emit = defineEmits<{ enter: [] }>();

const TILE = 16;
const STEP_MS = 190;
const DARKNESS = "#100d14";

type Sheet = "atlas" | "objects" | "props" | "hero";
type Rect = readonly [x: number, y: number, w: number, h: number];

// Source rectangles in the game's sheets (game client, `features/dungeon/tiles/`).
const UPPER_WALL = [325, 343, 361, 379, 397, 415].map((x) => [x, 181] as const);
const LOWER_WALL = [73, 91, 109, 127, 145, 163].map((x) => [x, 199] as const);
const FLOOR: Rect = [397, 199, 16, 16];
const CRACKED_FLOOR: Rect = [469, 199, 16, 16];
const PILLARS: Rect[] = [
  [155, 235, 24, 34],
  [181, 235, 24, 34],
];
const BARREL: Rect = [169, 37, 16, 22];
const CANDELABRUM: Rect = [329, 37, 14, 22];
const BANNERS: Rect[] = [
  [2, 1, 28, 30],
  [2, 33, 28, 30],
];
const COBWEB: Rect = [359, 7, 23, 20];

const root = ref<HTMLElement | null>(null);
const canvas = ref<HTMLCanvasElement | null>(null);
const scale = ref(4);
const size = reactive({ width: 360, height: 208 });
const opened = ref<number[]>([]);

let origin: Tile = { x: 0, y: 0 };
let unlit = 0;
const gateOpen = computed(() => opened.value.length === room.chests.length);
const message = computed(() => {
  if (gateOpen.value) return "The gate is open. Walk in to play.";
  if (!opened.value.length) return "Click a tile, or use the arrow keys.";
  return `${opened.value.length} of ${room.chests.length} chests open.`;
});

const hero = {
  at: { ...room.start },
  from: { ...room.start },
  movedAt: -Infinity,
  facing: 0,
  path: [] as Tile[],
};
let slimes: { at: Tile; from: Tile; movedAt: number; nextAt: number }[] = [];
let gateOpenedAt = Infinity;
let leaving = false;
let reduced = false;

const images = {} as Record<Sheet, HTMLImageElement>;
let frame = 0;
let visible = true;
let ready = false;

function load(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Missing sheet: ${url}`));
    image.src = url;
  });
}

/** Screen pixels per art pixel, by width of the room. */
function scaleFor(width: number): number {
  if (width >= 1800) return 5;
  if (width >= 1280) return 4;
  return width >= 640 ? 3 : 2;
}

/** Fits the room to the element: whole pixels only, so that the art stays crisp. */
function fit(): void {
  const box = root.value?.getBoundingClientRect();
  if (!box?.width) return;
  const wide = box.width >= 1024;
  scale.value = scaleFor(box.width);
  size.width = Math.ceil(box.width / scale.value);
  size.height = Math.ceil(box.height / scale.value);
  // On a wide screen the text has the left of the wall, the room the right.
  const left = wide
    ? size.width - room.width * TILE - TILE / 2
    : (size.width - room.width * TILE) / 2;
  const top = size.height - room.height * TILE - (wide ? TILE : 0);
  origin = { x: Math.round(left), y: Math.round(top) };
  // Light never reaches the text beside the room.
  unlit = wide ? origin.x - TILE / 2 : 0;
}

function reset(): void {
  opened.value = [];
  hero.at = { ...room.start };
  hero.from = { ...room.start };
  hero.path = [];
  gateOpenedAt = Infinity;
  slimes = room.slimes.map((at, index) => ({
    at,
    from: at,
    movedAt: -Infinity,
    nextAt: 1200 + index * 900,
  }));
}

// --- Moving ---------------------------------------------------------------------------

/** 0 to 1 along the current step. */
const progress = (movedAt: number, now: number) =>
  reduced ? 1 : Math.min((now - movedAt) / STEP_MS, 1);

/** The row of the hero sheet for a step: down, up, right, left. */
function facingRow(from: Tile, to: Tile): number {
  if (to.y > from.y) return 0;
  if (to.y < from.y) return 1;
  return to.x > from.x ? 2 : 3;
}

function stepTo(tile: Tile, now: number): void {
  hero.from = hero.at;
  hero.at = tile;
  hero.movedAt = now;
  hero.facing = facingRow(hero.from, tile);
}

function arrive(now: number): void {
  if (gateOpen.value && sameTile(hero.at, room.gate)) {
    if (!leaving) emit("enter");
    leaving = true;
    return;
  }
  room.chests.forEach((chest, index) => {
    if (opened.value.includes(index) || !isAdjacent(hero.at, chest)) return;
    opened.value = [...opened.value, index];
    if (gateOpen.value) gateOpenedAt = now;
  });
}

function advance(now: number): void {
  if (progress(hero.movedAt, now) < 1) return;
  arrive(now);
  const next = hero.path.shift();
  if (next) stepTo(next, now);
}

function hop(now: number): void {
  for (const slime of slimes) {
    if (now < slime.nextAt) continue;
    slime.nextAt = now + 1600 + Math.random() * 1800;
    const around = [
      { x: slime.at.x + 1, y: slime.at.y },
      { x: slime.at.x - 1, y: slime.at.y },
      { x: slime.at.x, y: slime.at.y + 1 },
      { x: slime.at.x, y: slime.at.y - 1 },
    ].filter(
      (tile) =>
        isWalkable(room, tile, false) &&
        !sameTile(tile, hero.at) &&
        !slimes.some((other) => sameTile(other.at, tile)),
    );
    const to = around[Math.floor(Math.random() * around.length)];
    if (!to) continue;
    slime.from = slime.at;
    slime.at = to;
    slime.movedAt = now;
  }
}

function walkTo(tile: Tile): void {
  hero.path = findPath(room, hero.at, tile, gateOpen.value);
  if (reduced) while (hero.path.length) advance(performance.now());
  if (reduced) arrive(performance.now());
  redraw();
}

let played = false;

function onPointer(event: PointerEvent): void {
  const box = canvas.value!.getBoundingClientRect();
  played = true;
  const x = (event.clientX - box.left) / scale.value - origin.x;
  const y = (event.clientY - box.top) / scale.value - origin.y;
  // The arch is four tiles wide and high: anywhere in it means "through the gate".
  const middle = (room.gate.x + 0.5) * TILE;
  if (y < 0 && y > -48 && Math.abs(x - middle) < 24) walkTo(room.gate);
  else walkTo({ x: Math.floor(x / TILE), y: Math.floor(y / TILE) });
}

const KEYS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

function onKeydown(event: KeyboardEvent): void {
  const move = KEYS[event.key];
  if (!move) return;
  event.preventDefault();
  played = true;
  const next = { x: hero.at.x + move[0], y: hero.at.y + move[1] };
  if (!isWalkable(room, next, gateOpen.value)) return;
  // A key pressed during a step is played right after it.
  if (hero.path.length < 2) walkTo(next);
}

// --- Drawing --------------------------------------------------------------------------

/** The frame of the gate, from closed (0) to raised (4). */
function gateFrameAt(now: number): number {
  if (!gateOpen.value) return 0;
  return reduced ? 4 : Math.min(Math.floor((now - gateOpenedAt) / 160), 4);
}

function draw(now: number): void {
  const context = canvas.value?.getContext("2d");
  if (!context || !ready) return;
  context.imageSmoothingEnabled = false;
  const put = (sheet: Sheet, [x, y, w, h]: Rect, dx: number, dy: number) =>
    context.drawImage(
      images[sheet],
      x,
      y,
      w,
      h,
      Math.round(dx),
      Math.round(dy),
      w,
      h,
    );
  const still = reduced ? 0 : now;
  const loop = (frames: number, duration: number, delay = 0) =>
    Math.floor(((still + delay) / duration) * frames) % frames;
  const px = (tile: Tile) => ({
    x: origin.x + tile.x * TILE,
    y: origin.y + tile.y * TILE,
  });
  const between = (from: Tile, to: Tile, movedAt: number) => {
    const t = progress(movedAt, now);
    return px({
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
    });
  };

  // Ground and wall, over the whole width: the dark hides where the room stops.
  context.fillStyle = DARKNESS;
  context.fillRect(0, 0, size.width, size.height);
  const firstColumn = Math.floor(-origin.x / TILE) - 1;
  const lastColumn = firstColumn + Math.ceil(size.width / TILE) + 2;
  const wallTop = -Math.ceil(origin.y / TILE) - 1;
  for (let x = firstColumn; x <= lastColumn; x++) {
    const brick = ((x % 6) + 6) % 6;
    for (let y = wallTop; y < 0; y++) {
      const [sx, sy] = (y % 2 === 0 ? UPPER_WALL : LOWER_WALL)[brick]!;
      const at = px({ x, y });
      put("atlas", [sx, sy, TILE, TILE], at.x, at.y);
    }
    for (let y = 0; y <= room.height + 1; y++) {
      const at = px({ x, y });
      const cracked = (x * 7 + y * 13) % 17 === 0;
      put("atlas", cracked ? CRACKED_FLOOR : FLOOR, at.x, at.y);
    }
  }

  // On the wall.
  const gate = px(room.gate);
  const gateFrame = gateFrameAt(now);
  BANNERS.forEach((banner, index) => {
    const at = px({ x: room.gate.x + (index ? 2.6 : -3.4), y: -3 });
    put("props", banner, at.x, at.y - 4);
  });
  const corner = px({ x: room.width - 1, y: -5 });
  put("props", COBWEB, corner.x, corner.y);
  put("objects", [gateFrame * 64, 0, 64, 64], gate.x - 24, gate.y - 47);
  room.torches.forEach((x, index) => {
    const at = px({ x, y: -3 });
    put(
      "objects",
      [128 + loop(5, 700, index * 230) * 32, 64, 32, 32],
      at.x - 8,
      at.y,
    );
  });

  // On the floor, from back to front: what stands lower hides what stands behind it.
  const standing: { depth: number; paint: () => void }[] = [];
  const stand = (tile: Tile, paint: (at: Tile) => void) =>
    standing.push({ depth: tile.y, paint: () => paint(px(tile)) });
  room.pillars.forEach((tile, index) =>
    stand(tile, (at) =>
      put("atlas", PILLARS[index === 2 ? 1 : 0]!, at.x - 4, at.y - 18),
    ),
  );
  room.barrels.forEach((tile) =>
    stand(tile, (at) => put("props", BARREL, at.x, at.y - 8)),
  );
  room.candelabra.forEach((tile) =>
    stand(tile, (at) => put("props", CANDELABRUM, at.x + 1, at.y - 8)),
  );
  room.chests.forEach((tile, index) =>
    stand(tile, (at) => {
      const row = 64 + index * 32;
      if (opened.value.includes(index))
        put("objects", [100, row, 24, 32], at.x - 4, at.y - 16);
      else put("objects", [0, row, 32, 32], at.x - 8, at.y - 16);
    }),
  );
  slimes.forEach((slime, index) => {
    const at = between(slime.from, slime.at, slime.movedAt);
    const moving = progress(slime.movedAt, now) < 1;
    standing.push({
      depth: slime.at.y - 0.1,
      paint: () =>
        put(
          "objects",
          [
            moving ? 64 : 160 + loop(3, 900, index * 300) * 32,
            160 + index * 32,
            32,
            32,
          ],
          at.x - 8,
          at.y - 8,
        ),
    });
  });
  const heroAt = between(hero.from, hero.at, hero.movedAt);
  const walking = progress(hero.movedAt, now) < 1 || hero.path.length > 0;
  standing.push({
    depth: hero.at.y,
    paint: () =>
      put(
        "hero",
        [
          (walking ? 4 + loop(4, 480) : loop(4, 900)) * 48,
          hero.facing * 48,
          48,
          48,
        ],
        heroAt.x - 16,
        heroAt.y - 27,
      ),
  });
  standing.sort((a, b) => a.depth - b.depth);
  standing.forEach(({ paint }) => paint());

  light(context, heroAt, still);
}

let shade: HTMLCanvasElement | null = null;

/** The dark, with stepped holes where a flame burns: the light of the game has no blur. */
function light(
  context: CanvasRenderingContext2D,
  heroAt: Tile,
  now: number,
): void {
  shade ??= document.createElement("canvas");
  shade.width = size.width;
  shade.height = size.height;
  const dark = shade.getContext("2d")!;
  dark.fillStyle = DARKNESS;
  dark.globalAlpha = 0.86;
  dark.fillRect(0, 0, size.width, size.height);
  dark.globalCompositeOperation = "destination-out";
  const flicker = Math.round(Math.sin(now / 170) + Math.sin(now / 430) * 1.2);
  const flames = [
    { x: heroAt.x + 8, y: heroAt.y - 2, radius: 78 },
    ...room.torches.map((x) => ({
      x: origin.x + x * TILE + 8,
      y: origin.y - 2.4 * TILE,
      radius: 50,
    })),
  ];
  if (gateOpen.value)
    flames.push({
      x: origin.x + (room.gate.x + 0.5) * TILE,
      y: origin.y - TILE,
      radius: 56,
    });
  for (const { x, y, radius } of flames)
    for (const [ring, alpha] of [
      [1, 0.34],
      [0.8, 0.42],
      [0.58, 0.6],
      [0.36, 0.8],
    ] as const) {
      dark.globalAlpha = alpha;
      disc(
        dark,
        Math.round(x),
        Math.round(y),
        Math.round(radius * ring) + flicker,
      );
    }
  dark.globalCompositeOperation = "source-over";
  // Back to the dark in three steps, as everywhere else.
  for (const step of [0, 20, 40]) {
    dark.globalAlpha = 0.5;
    dark.fillRect(0, 0, Math.max(unlit - step, 0), size.height);
  }
  context.drawImage(shade, 0, 0);
}

/** A disc without anti-aliasing: rows of whole pixels, two by two. */
function disc(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
): void {
  context.beginPath();
  for (let row = -radius; row < radius; row += 2) {
    const half = Math.round(Math.sqrt(radius * radius - row * row) / 2) * 2;
    context.rect(x - half, y + row, half * 2, 2);
  }
  context.fill();
}

// --- Life cycle -----------------------------------------------------------------------

function tick(now: number): void {
  advance(now);
  hop(now);
  draw(now);
  frame = visible && !reduced ? requestAnimationFrame(tick) : 0;
}

function redraw(): void {
  if (!frame) draw(performance.now());
}

function resume(): void {
  if (!frame && visible && !reduced) frame = requestAnimationFrame(tick);
}

let cleanUp: (() => void) | undefined;

onMounted(async () => {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  reduced = motion.matches;
  reset();
  fit();
  const resize = new ResizeObserver(async () => {
    fit();
    await nextTick(); // The canvas is cleared when its size changes.
    redraw();
  });
  resize.observe(root.value!);
  const sight = new IntersectionObserver(([entry]) => {
    visible = entry!.isIntersecting;
    resume();
  });
  sight.observe(root.value!);
  // The hero opens the first chest alone: the visitor sees what there is to do.
  const invite = setTimeout(() => {
    if (!played && !reduced) walkTo(room.chests[0]!);
  }, 1400);
  cleanUp = () => {
    clearTimeout(invite);
    resize.disconnect();
    sight.disconnect();
    cancelAnimationFrame(frame);
  };

  const [atlas, objects, props, warrior] = await Promise.all(
    [atlasUrl, objectsUrl, propsUrl, heroUrl].map(load),
  );
  Object.assign(images, { atlas, objects, props, hero: warrior });
  ready = true;
  redraw();
  resume();
});
onBeforeUnmount(() => cleanUp?.());
</script>

<template>
  <!-- ADR-FE-015: as in the game, the board takes the arrow keys once focused, so it is a
       focusable application region with instructions. -->
  <!-- eslint-disable-next-line vuejs-accessibility/no-static-element-interactions -->
  <div
    ref="root"
    class="lantern-room"
    role="application"
    aria-label="A room of the dungeon"
    aria-describedby="lantern-room-help"
    :tabindex="0"
    @keydown="onKeydown"
  >
    <canvas
      ref="canvas"
      class="lantern-room__canvas"
      :width="size.width"
      :height="size.height"
      :style="{
        inlineSize: `${size.width * scale}px`,
        blockSize: `${size.height * scale}px`,
      }"
      role="presentation"
      @pointerdown="onPointer"
    />
    <p id="lantern-room-help" class="visually-hidden">
      A small playable room. Use the arrow keys to walk. Stand next to the three
      chests to open them, then walk through the gate to start the game.
    </p>
    <p class="lantern-room__message" aria-live="polite" aria-atomic="true">{{ message }}</p>
  </div>
</template>

<style scoped lang="scss">
.lantern-room {
  position: relative;
  overflow: hidden;
  background-color: var(--color-surface-sunken);

  &:focus-visible {
    outline-offset: -4px;
  }

  &__canvas {
    max-width: none;
    image-rendering: pixelated;
    cursor: pointer;
    touch-action: manipulation;
  }

  &__message {
    position: absolute;
    inset-block-end: var(--space-4);
    inset-inline-end: var(--space-5);
    margin: 0;
    padding: var(--space-1) var(--space-3);
    background-color: var(--color-surface-base);
    box-shadow: var(--frame-subtle);
    font-family: var(--font-family-display);
    font-size: var(--font-size-sm);
    pointer-events: none;
  }
}
</style>
