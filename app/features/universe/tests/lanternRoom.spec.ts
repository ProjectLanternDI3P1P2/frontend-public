import { describe, expect, it } from "vitest";
import { findPath, isAdjacent, isWalkable, ROOM as room } from "../lanternRoom";

describe("the landing room", () => {
  it("lets the hero reach every chest, then the open gate", () => {
    let hero = room.start;
    expect(isWalkable(room, hero, false)).toBe(true);
    for (const chest of room.chests) {
      hero = findPath(room, hero, chest, false).at(-1)!;
      expect(isAdjacent(hero, chest)).toBe(true);
    }
    expect(findPath(room, hero, room.gate, true).at(-1)).toEqual(room.gate);
  });

  it("keeps the gate shut until the chests are open", () => {
    expect(isWalkable(room, room.gate, false)).toBe(false);
    expect(findPath(room, room.start, room.gate, false).at(-1)).toEqual({
      x: room.gate.x,
      y: 0,
    });
  });

  it("has every slime standing on free floor", () => {
    for (const slime of room.slimes)
      expect(isWalkable(room, slime, false)).toBe(true);
  });

  it("has no way out but the gate", () => {
    expect(findPath(room, room.start, { x: 99, y: 99 }, true)).toEqual([]);
  });
});
