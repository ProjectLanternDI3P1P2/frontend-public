/**
 * Pure rules of the ranking page (F02). No framework, no I/O. The shared
 * presentation rules stay in `leaderboardRules.ts` (F00).
 */
import {
  RANKING_PERIOD_LABELS,
  RankDeltaDirection,
  formatRankDelta,
  podiumMedal,
  type RankingUrlState,
} from "./leaderboardRules";
import { RankingPeriod, type RankingEntry, type RankingQuery } from "./types";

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
  if (!(pageSize > 0) || !(totalCount > 0)) return 1;
  return Math.max(1, Math.ceil(totalCount / pageSize));
}

/** "10 of 220 · page 1 of 22". */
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
};

/** The accessible name of a trend: "Up 3 places", "No change", "New in the ranking". */
export function trendAccessibleName(delta: number | null | undefined): string {
  const { direction } = formatRankDelta(delta);
  const places = typeof delta === "number" ? Math.abs(Math.trunc(delta)) : 0;
  return TREND_NAMES[direction](places);
}

/** "Gold medal", "Silver medal", "Bronze medal" or null. */
export function medalLabel(rank: number): string | null {
  const medal = podiumMedal(rank);
  return medal ? `${medal[0]!.toUpperCase()}${medal.slice(1)} medal` : null;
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

/** "21 Oct 2026, 11:53 UTC"; a missing or invalid date reads "an unknown time". */
export function formatDateTime(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return "an unknown time";
  return `${date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  })} UTC`;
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
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${rest} min` : ""}`;
}
