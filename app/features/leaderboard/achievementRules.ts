import { STATISTICS_CATALOGUE } from "./statisticsCatalogue";
import type { HeroAchievement } from "./types";

export const achievementConditions = new Map<string, string>([
  ...STATISTICS_CATALOGUE.map(({ key, label }) => [key, label] as const),
  ["total-xp", "Total XP"],
  ["level", "Level"],
  ["max_levels_per_award", "Levels gained from one XP award"],
  ["best_run_xp", "XP earned in one run"],
  ["best_win_streak", "Consecutive dungeon wins"],
  ["recovery_wins", "Wins immediately after a defeat"],
  ["solo_wins", "Solo dungeon wins"],
  ["party_wins", "Group dungeon wins"],
  ["full_party_wins", "Group wins with everyone standing"],
  ["last_survivor_wins", "Wins as the last survivor"],
  ["winning_teammates", "Different teammates you have won with"],
  ["wins_with_same_teammate", "Wins with the same teammate"],
  ["hosted_wins", "Wins as the party host"],
  ["highest_difficulty_won", "Highest dungeon difficulty won"],
  ["above_level_wins", "Wins above your starting level"],
  ["bosses_killed", "Bosses killed"],
  ["secondary_bosses_killed", "Mini-bosses killed"],
  ["monster_types_defeated", "Different monster types defeated"],
  ["one_hp_wins", "Combat wins with one HP left"],
  ["podium_finishes", "Global top-three finishes at season end"],
]);

// The initial server titles are in French. Bind translations to the immutable
// definition and version so replacements can publish their own labels.
const titles = new Map<string, string>([
  ["dungeons_started", "First steps"],
  ["dungeons_completed", "Victorious return"],
  ["games_completed", "Veteran"],
  ["total-xp", "Experience earned"],
  ["level", "On the rise"],
  ["max_levels_per_award", "Double level-up"],
  ["best_run_xp", "XP harvest"],
  ["best_win_streak", "On a roll"],
  ["recovery_wins", "Comeback"],
  ["solo_wins", "Lone explorer"],
  ["party_wins", "Together"],
  ["full_party_wins", "Everyone comes home"],
  ["last_survivor_wins", "Last one standing"],
  ["winning_teammates", "Fellow travellers"],
  ["wins_with_same_teammate", "Loyal allies"],
  ["hosted_wins", "Expedition leader"],
  ["highest_difficulty_won", "High stakes"],
  ["above_level_wins", "Beyond your limits"],
  ["bosses_killed", "Boss hunter"],
  ["secondary_bosses_killed", "Mini-boss hunter"],
  ["monster_types_defeated", "Living bestiary"],
  ["one_hp_wins", "By a breath"],
  ["podium_finishes", "At the top"],
]);

export function achievementTitle(item: HeroAchievement): string {
  const title = item.version === 1 ? titles.get(item.achievementId) : null;
  return title ?? (item.label?.trim() || "Achievement");
}

export function validRate(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value >= 0 && value <= 1;
}

// Grants are authoritative. Never infer an unlock from the current counter.
// A retired definition can have a historic grant, but no current cohort rate.
export function achievementSummary(items: HeroAchievement[]) {
  const active = items.filter((item) => !item.retired);
  const grants = items.filter((item) => !!item.grantedAt);
  const earned = active.filter((item) => !!item.grantedAt);
  const latest = grants
    .filter((item) => Number.isFinite(Date.parse(item.grantedAt!)))
    .sort((a, b) => Date.parse(b.grantedAt!) - Date.parse(a.grantedAt!))[0];
  const rarest = earned
    .filter((item) => validRate(item.unlockRate))
    .sort((a, b) => a.unlockRate! - b.unlockRate!)[0];
  return {
    active: active.length,
    unlocked: earned.length,
    retired: grants.length - earned.length,
    remaining: active.length - earned.length,
    latest,
    rarest,
  };
}
