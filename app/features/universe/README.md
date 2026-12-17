# Feature — universe (public site)

**Owner squad:** Player (content), with Dungeon reviewing creature entries.

## Purpose

The game universe as discoverable content. This is where a curious visitor decides
whether the game is for them.

## Routes

None of its own: the landing page (`/`, static) composes these components.

- `LanternRoom.vue` — a room of the dungeon to play with, drawn on a canvas with the
  game's own sheets. Open the three chests, the gate rises, walk through it to play.
  `lanternRoom.ts` holds its rules. A teaser: no run, no fight, no service behind it.
- `HeroClasses.vue` — the three classes. Their names, descriptions, health and first
  abilities are copied from the seed of the Player service: change them there first.

## Assets

`app/assets/dungeon/` holds copies of the game client's sheets (ADR-FE-007 accepts the
duplication): `atlas-violet`, `objects` and `props` as they are, `wall`, `floor` and
`ladder` cut from the atlas, and one `hero-<class>` sheet per class, flattened from the
Mana Seed layers (48 x 48 cells; rows south, north, east, west; four cells on guard, then
four walking).

## APIs consumed

None.

## Test coverage

`tests/lanternRoom.spec.ts`: every chest and the gate can be reached.
