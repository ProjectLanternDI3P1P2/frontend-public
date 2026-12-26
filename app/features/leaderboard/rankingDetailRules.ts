/**
 * Pure display rules of the expanded ranking row.
 */
import { formatCount } from "./statisticsRules";
import { RunOutcome } from "./types";

/** Outcome as text, never only as a colour (RGAA). */
export const RUN_OUTCOME_LABELS: Record<RunOutcome, string> = {
  [RunOutcome.VICTORY]: "Victory",
  [RunOutcome.DEFEAT]: "Defeat",
  [RunOutcome.ABANDONED]: "Abandoned",
};

export const NO_RUN_YET = "No run yet";

/** 1234 → "1,234" (same locale as the statistics); missing values stay unavailable. */
export function formatNumber(value: number | null | undefined): string {
  return value == null || !Number.isFinite(value) ? "Unavailable" : formatCount(value);
}

/** An uncovered boss counter cannot establish that the hero defeated none. */
export function formatBossCount(
  value: number | null | undefined,
  covered?: boolean,
): string | null {
  if (covered === false || (value === 0 && covered !== true)) return null;
  return value == null || !Number.isFinite(value) ? null : formatCount(value);
}

/** Progress inside the level, clamped to 0..100 (whole percent). */
export function xpPercent(xpIntoLevel: number, xpForNextLevel: number): number | null {
  if (!Number.isFinite(xpIntoLevel) || !Number.isFinite(xpForNextLevel))
    return null;
  if (xpForNextLevel <= 0 || xpIntoLevel < 0) return null;
  const ratio = Math.min(1, Math.max(0, xpIntoLevel / xpForNextLevel));
  return ratio === 1 ? 100 : Math.min(99, Math.round(ratio * 100));
}

/** "1,200 / 3,000 XP". */
export function formatXpProgress(
  xpIntoLevel: number,
  xpForNextLevel: number,
): string {
  return `${formatNumber(xpIntoLevel)} / ${formatNumber(xpForNextLevel)} XP`;
}

/** Distinguish an explicit zero from missing XP. */
export function formatXpGain(xp: number | null): string {
  if (xp == null || !Number.isFinite(xp)) return "XP unavailable";
  return `${xp > 0 ? "+" : ""}${formatNumber(xp)} XP`;
}

const DATE_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** ISO → "21 Oct 2026"; missing or invalid → "Unknown". */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "Unknown";
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "Unknown" : DATE_FORMAT.format(date);
}
