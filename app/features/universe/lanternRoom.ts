/**
 * The room of the landing page, as data: where things stand and how the hero gets there.
 * A teaser, not the game: no run, no fight, no service behind it. Open every chest and
 * the gate rises; walk through it to play. `LanternRoom.vue` draws it.
 */
export interface Tile {
  x: number;
  y: number;
}

export interface LanternRoomLayout {
  width: number;
  height: number;
  start: Tile;
  /** The doorway, in the north wall: one tile above the floor. */
  gate: Tile;
  chests: Tile[];
  pillars: Tile[];
  barrels: Tile[];
  candelabra: Tile[];
  slimes: Tile[];
  /** Columns of the wall that carry a torch. */
  torches: number[];
}

/** Eleven tiles wide, so that it fits a phone and the gate stands in the middle. */
export const ROOM: Readonly<LanternRoomLayout> = {
  width: 11,
  height: 7,
  start: { x: 5, y: 4 },
  gate: { x: 5, y: -1 },
  chests: [
    { x: 9, y: 1 },
    { x: 1, y: 1 },
    { x: 9, y: 6 },
  ],
  pillars: [
    { x: 2, y: 3 },
    { x: 8, y: 3 },
    { x: 2, y: 5 },
    { x: 8, y: 5 },
  ],
  barrels: [
    { x: 0, y: 4 },
    { x: 0, y: 5 },
    { x: 10, y: 4 },
  ],
  candelabra: [
    { x: 3, y: 0 },
    { x: 7, y: 0 },
  ],
  slimes: [
    { x: 3, y: 6 },
    { x: 9, y: 3 },
  ],
  torches: [0.4, 9.6],
};

export const sameTile = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y;

export const isAdjacent = (a: Tile, b: Tile) =>
  Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;

/** Can the hero stand there? The gate counts once it is open. */
export function isWalkable(
  room: LanternRoomLayout,
  tile: Tile,
  gateOpen: boolean,
): boolean {
  if (sameTile(tile, room.gate)) return gateOpen;
  if (tile.x < 0 || tile.y < 0 || tile.x >= room.width || tile.y >= room.height)
    return false;
  return ![
    ...room.chests,
    ...room.pillars,
    ...room.barrels,
    ...room.candelabra,
  ].some((blocked) => sameTile(blocked, tile));
}

/**
 * The shortest way, start excluded. Aiming at something solid (a chest, a pillar) leads
 * next to it. Empty when there is no way, or nothing to walk.
 */
export function findPath(
  room: LanternRoomLayout,
  from: Tile,
  to: Tile,
  gateOpen: boolean,
): Tile[] {
  const reached = isWalkable(room, to, gateOpen)
    ? (tile: Tile) => sameTile(tile, to)
    : (tile: Tile) => isAdjacent(tile, to);
  const queue: Tile[][] = [[from]];
  const seen = new Set([`${from.x},${from.y}`]);
  for (const path of queue) {
    const here = path.at(-1)!;
    if (reached(here)) return path.slice(1);
    for (const [dx, dy] of [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ] as const) {
      const next = { x: here.x + dx, y: here.y + dy };
      const key = `${next.x},${next.y}`;
      if (seen.has(key) || !isWalkable(room, next, gateOpen)) continue;
      seen.add(key);
      queue.push([...path, next]);
    }
  }
  return [];
}
