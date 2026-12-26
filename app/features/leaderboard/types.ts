import type { EquipmentLook } from "./hero-look/equipmentLook";
import type { HeroAppearance } from "./hero-look/heroLook";

/**
 * Leaderboard capability — hand-written types (ADR-FE-011).
 *
 * The leaderboard backend owns the HTTP response shapes used here.
 */

/** GET leaderboard/players/{playerId}/heroes/{heroId}/statistics */
export interface HeroStatisticsResponse {
  heroId: string;
  /** ISO 8601, null when the hero has never been consolidated. */
  consolidatedAt: string | null;
  isConsolidating: boolean;
  /** True when these values were seeded for local development. */
  isDemo?: boolean;
  /** Only explicitly reported counters are safe to display, including zero. */
  statistics: HeroStatisticValue[];
}

export type StatisticScope = "hero" | "account" | "wallet";
export type StatisticUnit = "number" | "ratio" | "seconds" | "date" | "text" | "gold";
export type StatisticStatus = "available" | "partial" | "unavailable" | "notRequested";

export interface ExplorerDefinition {
  key: string;
  category: number;
  family: string;
  label: string;
  scope: StatisticScope;
  unit: StatisticUnit;
}

export interface ExplorerItem extends ExplorerDefinition {
  status: StatisticStatus;
  notOccurred?: boolean;
  values: { label: string | null; value: string }[];
}

/** All definitions are returned, but only one category contains measurements. */
export interface HeroExplorerResponse {
  heroId: string;
  asOf: string | null;
  category: number;
  items: ExplorerItem[];
}

export type AchievementScope = "hero" | "player";

/** The public site reads English copy. Earlier hero publications omit scope and English fields. */
export interface HeroAchievement {
  achievementId: string;
  version: number;
  statKey: string;
  target: number;
  value: number | null;
  complete: boolean;
  grantedAt: string | null;
  retired: boolean;
  unlockRate: number | null;
  scope?: AchievementScope;
  heroClass?: HeroClass | null;
  labelEn?: string;
  conditionEn?: string;
  classProgress?: HeroClass[] | null;
}

export interface HeroAchievementsResponse {
  items: HeroAchievement[];
  asOf: string | null;
}

export interface HeroStatisticValue {
  key: string;
  value: number;
}

export enum HeroClass {
  WARRIOR = "warrior",
  SHAMAN = "shaman",
  MAGE = "mage",
}
export enum RankingPeriod {
  ALL_TIME = "all-time",
  SEASON = "season",
  WEEK = "week",
}
export interface RankingPeriodInfo {
  kind: RankingPeriod;
  startAt: string | null;
  endAt: string | null;
  complete: boolean;
}

/** Special presentation formats. The published catalogue controls the available sorts. */
export enum RankingSort {
  SCORE = "score",
  TOTAL_XP = "total-xp",
  LEVEL = "level",
  WIN_RATE = "win-rate",
  LAST_ACTIVITY = "last-activity",
}
export interface RankingStatistic {
  key: string;
  label: string;
  sortable: boolean;
  counted: boolean;
  multiplier: number;
  /** Earlier catalogues did not report coverage. */
  covered?: boolean;
}

export enum RankingStatus {
  LIVE = "live",
  LAGGING = "lagging",
  REBUILDING = "rebuilding",
  FROZEN = "frozen",
}
export enum RunOutcome {
  VICTORY = "victory",
  DEFEAT = "defeat",
  ABANDONED = "abandoned",
}
export interface RankingQuery {
  heroClass: HeroClass | null; // null = toutes les classes
  period: RankingPeriod; // défaut ALL_TIME
  search: string; // "" = pas de recherche (sur playerName ou heroName, insensible à la casse)
  sort: string; // A catalogue key, defaulting to score.
  page: number; // à partir de 1
  pageSize: number;
}

export interface PublicRankingEntry {
  visual?: RankingHeroVisual | null;
  profileRef?: string | null;
  rank: number;
  rankDelta: number | null; // >0 monte, <0 descend, 0 stable
  isNew?: boolean;
  heroId: string;
  heroName: string;
  heroClass: HeroClass;
  level: number;
  totalXp: number;
  score: number;
  /** Value of a selected counter without its own dedicated field. */
  sortValue?: number | null;
  playerName: string | null;
  runs?: number;
  winRate?: number;
  lastActivityAt?: string | null;
}

export interface RankingEntry extends PublicRankingEntry {
  runs: number;
  winRate: number; // 0..1
  lastActivityAt: string | null; // ISO 8601
  playerId: string | null; // Only the ownership marker "me" survives normalization.
}

export interface RankingStatusDetail {
  lagSeconds: number | null; // LAGGING
  pendingCount: number | null; // LAGGING
  correctUpTo: string | null; // LAGGING : classement certain jusqu'à cette date
  rebuildProgress: number | null; // REBUILDING : 0..1
  snapshotAt: string | null; // REBUILDING : instantané affiché « as of »
  frozenAt: string | null; // FROZEN
  reason: string | null; // FROZEN / LAGGING : texte libre
}

export interface RankingSeason {
  id: string;
  label: string;
  openedAt: string;
  previousSeasonId: string | null;
}

// GET leaderboard/heroes?class&period&search&sort&page&pageSize
export interface RankingResponse {
  periodInfo?: RankingPeriodInfo;
  catalogue: RankingStatistic[];
  consolidatedAt: string | null;
  status: RankingStatus;
  statusDetail: RankingStatusDetail;
  season: RankingSeason;
  page: number;
  pageSize: number;
  totalCount: number; // héros classés correspondant aux filtres
  entries: RankingEntry[]; // la page demandée, triée
  me: RankingEntry[]; // tous les héros du joueur courant correspondant aux filtres (peut être vide)
}

export interface RunTeammate {
  heroName: string;
  publicHandle: string;
}

export interface RankingRun {
  /** Initial roster size, including heroes who left. Older responses omit it. */
  partySize?: number | null;
  teammates?: RunTeammate[];
  outcome: RunOutcome;
  heroId: string;
  finalFloor: number;
  xp: number;
  endedAt: string;
}
// GET leaderboard/heroes/{heroId}
export interface RankingHeroDetail {
  visual?: RankingHeroVisual | null;
  heroId: string;
  heroName: string;
  heroClass: HeroClass;
  level: number;
  ngTier: number | null;
  /** Only a recorded creation date, never the first observed activity. */
  createdAt: string | null;
  xpIntoLevel: number;
  xpForNextLevel: number;
  bossesCovered?: boolean;
  lastRuns: RankingRun[]; // au plus 4, le plus récent d'abord
  bossesDefeated: number;
  deepestFloor: number;
  isDemo?: boolean;
  playerId: string | null;
}

// GET leaderboard/public
export interface PublicRankingResponse {
  periodInfo?: RankingPeriodInfo;
  catalogue: RankingStatistic[];
  consolidatedAt: string | null;
  season: RankingSeason;
  totalCount: number;
  page: number;
  entries: PublicRankingEntry[];
}

export interface PlayerHero {
  id: string;
  name: string;
  isSelected: boolean;
}

export interface ProfileHero {
  visual?: RankingHeroVisual | null;
  heroId: string;
  name: string;
  className: string;
  level: number;
  totalXp: number;
  rank: number | null;
  runs: number;
  victories: number;
  bossesDefeated: number;
}

export interface PlayerProfile {
  bossesCovered?: boolean;
  displayName: string;
  publicHandle: string | null;
  newGamePlusLevel: number | null;
  completedSessionCount: number;
  heroes: ProfileHero[];
  runs: RankingRun[];
  totalCount: number;
  page: number;
  pageSize: number;
  isDemo: boolean;
}

export interface ProfileQuery {
  party: "" | "solo" | "group";
  heroId: string;
  outcome: RunOutcome | "";
  page: number;
}

export interface LeaderboardApi {
  getOwnProfile(query: ProfileQuery, signal?: AbortSignal): Promise<PlayerProfile>;
  getPlayerProfile(
    playerId: string,
    query: ProfileQuery,
    signal?: AbortSignal,
  ): Promise<PlayerProfile>;
  listPlayerHeroes(signal?: AbortSignal): Promise<PlayerHero[]>;
  getHeroExplorer(
    heroId: string,
    category: number,
    signal?: AbortSignal,
  ): Promise<HeroExplorerResponse>;
  getHeroAchievements(
    heroId: string,
    signal?: AbortSignal,
  ): Promise<HeroAchievementsResponse>;
  getPlayerAchievements(signal?: AbortSignal): Promise<HeroAchievementsResponse>;
  getHeroStatistics(
    playerId: string,
    heroId: string,
    signal?: AbortSignal,
  ): Promise<HeroStatisticsResponse>; // F01, inchangé
  getRanking(
    query: RankingQuery,
    signal?: AbortSignal,
  ): Promise<RankingResponse>;
  getRankingHeroDetail(
    heroId: string,
    signal?: AbortSignal,
  ): Promise<RankingHeroDetail>;
  getPublicRanking(
    query: RankingQuery,
    signal?: AbortSignal,
  ): Promise<PublicRankingResponse>;
}

export enum StatisticCategory {
  GAMES = "games",
  DUNGEON = "dungeon",
  COMBAT = "combat",
  REWARDS = "rewards",
}

/** Display groups on the private statistics page. Ranking rules come from RankingStatistic. */
export interface StatisticDefinition {
  key: string;
  label: string;
  category: StatisticCategory;
}

/** A catalogue statistic with its cumulated value, ready to display. */
export interface HeroStatistic extends StatisticDefinition {
  value: number;
}

export interface StatisticGroup {
  category: StatisticCategory;
  label: string;
  statistics: HeroStatistic[];
}

export enum LoadStatus {
  LOADING = "loading",
  READY = "ready",
  EMPTY = "empty",
  ERROR = "error",
}

export interface ConsolidationInfo {
  consolidatedAt: string | null;
  /** "Updated 3 min ago", "Not consolidated yet"… */
  label: string;
  isConsolidating: boolean;
}

export interface RankingHeroVisual {
  appearance: Partial<HeroAppearance>;
  equipment?: EquipmentLook[] | null;
}
