/**
 * Pure rules of the ranking page (F02). No framework, no I/O. The shared
 * presentation rules stay in `leaderboardRules.ts` (F00).
 */
import {
  RANKING_PERIOD_LABELS,
  RankDeltaDirection,
  formatRankDelta,
  formatWinRate,
  podiumMedal,
  type RankingUrlState,
} from "./leaderboardRules";
import { formatCount } from "./statisticsRules";
import {
  RankingPeriod,
  RankingSort,
  type PublicRankingEntry,
  type RankingEntry,
  type RankingQuery,
} from "./types";

/** Debounce of the display-name search, in milliseconds. */
export const SEARCH_DEBOUNCE_MS = 300;

/** True when the class filter or the search narrows the ranking. */
export function hasNarrowingFilters(
  state: Pick<RankingQuery, "heroClass" | "search">,
): boolean {
  return state.heroClass !== null || state.search.trim() !== "";
}

/**
 * The new state after a control changes: any change but the page itself goes
 * back to page 1.
 */
export function withChange(
  state: RankingUrlState,
  change: Partial<RankingUrlState>,
): RankingUrlState {
  const next = { ...state, ...change };
  const onlyPage = Object.keys(change).every((key) => key === "page");
  return onlyPage ? next : { ...next, page: 1 };
}

// ------------------------------------------------------------------ labels

export function periodLabel(
  period: RankingPeriod,
  seasonLabel?: string | null,
): string {
  if (period === RankingPeriod.SEASON && seasonLabel?.trim())
    return seasonLabel.trim();
  return RANKING_PERIOD_LABELS[period];
}

/** "1 hero ranked", "220 heroes ranked". */
export function rankedCountLabel(totalCount: number): string {
  const count = Math.max(0, Math.trunc(totalCount) || 0);
  return `${count.toLocaleString("en-GB")} ${count === 1 ? "hero" : "heroes"} ranked`;
}

export function pageCount(totalCount: number, pageSize: number): number {
  if (pageSize <= 0 || totalCount <= 0) return 1;
  const pages = Math.ceil(totalCount / pageSize);
  return Number.isFinite(pages) ? Math.max(1, pages) : 1;
}

/** "50 of 220 · page 1 of 5". */
export function paginationSummary(
  shown: number,
  totalCount: number,
  page: number,
  pageSize: number,
): string {
  const total = Math.max(0, totalCount);
  return `${shown} of ${total} · page ${page} of ${pageCount(total, pageSize)}`;
}

const TREND_NAMES: Record<RankDeltaDirection, (places: number) => string> = {
  [RankDeltaDirection.UP]: (places) =>
    `Up ${places} ${places === 1 ? "place" : "places"}`,
  [RankDeltaDirection.DOWN]: (places) =>
    `Down ${places} ${places === 1 ? "place" : "places"}`,
  [RankDeltaDirection.STABLE]: () => "No change",
  [RankDeltaDirection.NEW]: () => "New in the ranking",
  [RankDeltaDirection.UNAVAILABLE]: () => "No previous ranking available",
};

export function trendAccessibleName(
  delta: number | null | undefined,
  isNew = false,
): string {
  const { direction } = formatRankDelta(delta, isNew);
  const places = typeof delta === "number" ? Math.abs(Math.trunc(delta)) : 0;
  return TREND_NAMES[direction](places);
}

/** "Gold medal", "Silver medal", "Bronze medal" or null. */
export function medalLabel(rank: number): string | null {
  const medal = podiumMedal(rank);
  return medal ? `${medal[0]!.toUpperCase()}${medal.slice(1)} medal` : null;
}

/** The value of a column of the ranking, as text. */
export function displayMetric(entry: PublicRankingEntry, key: string): string {
  switch (key) {
    case RankingSort.SCORE:
      return entry.score == null ? "—" : formatCount(entry.score);
    case RankingSort.LEVEL:
      return formatCount(entry.level);
    case RankingSort.TOTAL_XP:
      return formatCount(entry.totalXp);
    case RankingSort.WIN_RATE:
      return entry.winRate == null ? "—" : formatWinRate(entry.winRate);
    case "runs":
      return entry.runs == null ? "—" : formatCount(entry.runs);
    default:
      return entry.sortValue == null ? "—" : formatCount(entry.sortValue);
  }
}

// ---------------------------------------------------------------- podium

const PODIUM_SIZE = 3;

/**
 * The top of the first page, taken out of the table to stand on the podium. Empty when
 * the page does not hold the first three: the table then shows everyone.
 */
export function podiumEntries(
  entries: readonly PublicRankingEntry[],
  page: number,
): PublicRankingEntry[] {
  const top = entries.slice(0, PODIUM_SIZE);
  const complete =
    page === 1 &&
    top.length === PODIUM_SIZE &&
    top.every(({ rank }) => rank <= PODIUM_SIZE);
  return complete ? top : [];
}

// ------------------------------------------------------------------ mine

/** My heroes that are not on the page, by rank: pinned under the table. */
export function pinnedHeroes(
  me: readonly RankingEntry[],
  entries: readonly RankingEntry[],
): RankingEntry[] {
  const onPage = new Set(entries.map((entry) => entry.heroId));
  return me.filter((entry) => !onPage.has(entry.heroId));
}

/** "45 seconds", "7 min", "2 h 5 min"; a missing lag reads "an unknown time". */
export function formatLag(seconds: number | null | undefined): string {
  if (typeof seconds !== "number" || !Number.isFinite(seconds) || seconds < 0) {
    return "an unknown time";
  }
  const whole = Math.round(seconds);
  if (whole < 60) return `${whole} ${whole === 1 ? "second" : "seconds"}`;
  const minutes = Math.round(whole / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}
