/**
 * Display groups for the hero statistics page. The ranking endpoints supply
 * their own sorting and scoring metadata with each published result.
 */
import { StatisticCategory, type StatisticDefinition } from "./types";

/** Display order of the categories. */
export const STATISTIC_CATEGORIES: readonly {
  category: StatisticCategory;
  label: string;
}[] = [
  { category: StatisticCategory.GAMES, label: "Games" },
  { category: StatisticCategory.DUNGEON, label: "Dungeon" },
  { category: StatisticCategory.COMBAT, label: "Combat" },
  { category: StatisticCategory.REWARDS, label: "Rewards" },
];

export const STATISTICS_CATALOGUE: readonly StatisticDefinition[] = [
  // player.game-session-*
  {
    key: "games_played",
    label: "Games played",
    category: StatisticCategory.GAMES,
  },
  {
    key: "games_completed",
    showWhenZero: true,
    label: "Games completed",
    category: StatisticCategory.GAMES,
  },
  {
    key: "lobbies_joined",
    showWhenZero: true,
    label: "Lobbies joined",
    category: StatisticCategory.GAMES,
  },
  // dungeon.*
  {
    key: "dungeons_started",
    showWhenZero: true,
    label: "Dungeons started",
    category: StatisticCategory.DUNGEON,
  },
  {
    key: "runs_solo",
    showWhenZero: true,
    label: "Solo runs",
    category: StatisticCategory.DUNGEON,
  },
  {
    key: "runs_in_party",
    showWhenZero: true,
    label: "Group runs",
    category: StatisticCategory.DUNGEON,
  },
  {
    key: "dungeons_completed",
    showWhenZero: true,
    label: "Dungeons won",
    category: StatisticCategory.DUNGEON,
  },
  {
    key: "rooms_explored",
    label: "Rooms explored",
    category: StatisticCategory.DUNGEON,
  },
  {
    key: "chests_opened",
    label: "Chests opened",
    category: StatisticCategory.DUNGEON,
  },
  // combat.*
  {
    key: "combats_fought",
    label: "Combats fought",
    category: StatisticCategory.COMBAT,
  },
  {
    key: "combats_won",
    label: "Combats won",
    category: StatisticCategory.COMBAT,
  },
  {
    key: "actions_performed",
    label: "Actions performed",
    category: StatisticCategory.COMBAT,
  },
  {
    key: "consumables_used",
    label: "Consumables used",
    category: StatisticCategory.COMBAT,
  },
  // rewards.*
  {
    key: "rewards_earned",
    label: "Rewards earned",
    category: StatisticCategory.REWARDS,
  },
  {
    key: "items_consumed",
    label: "Items consumed",
    category: StatisticCategory.REWARDS,
  },
  {
    key: "purchases_made",
    label: "Purchases made",
    category: StatisticCategory.REWARDS,
  },
  {
    key: "equipment_changes",
    label: "Equipment changes",
    category: StatisticCategory.REWARDS,
  },
];
