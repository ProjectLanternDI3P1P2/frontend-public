import {
  RunOutcome,
  type PlayerProfile,
  type ProfileQuery,
  type RankingEntry,
  type RankingRun,
} from "./types";

export function validProfileRef(value: string): boolean {
  return (
    value.toLowerCase() !== "me" &&
    (/^[a-z0-9-]{1,32}$/i.test(value) ||
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(value))
  );
}

export function profilePath(reference: string): string {
  return `/profiles/${encodeURIComponent(reference.toLowerCase())}`;
}

export function rankingProfilePath(entry: {
  profileRef?: string | null;
  playerId?: RankingEntry["playerId"];
}): string | null {
  const ref = entry.profileRef ?? entry.playerId;
  return ref && validProfileRef(ref) ? profilePath(ref) : null;
}

export function parseProfileQuery(raw: Record<string, unknown>): ProfileQuery {
  const page = typeof raw.page === "string" ? Number(raw.page) : 1;
  return {
    heroId:
      typeof raw.heroId === "string" && raw.heroId.length <= 128
        ? raw.heroId
        : "",
    party: raw.party === "solo" || raw.party === "group" ? raw.party : "",
    outcome:
      Object.values(RunOutcome).find((item) => item === raw.outcome) ?? "",
    page: Number.isInteger(page) && page > 0 && page <= 2147483647 ? page : 1,
  };
}

export function profileQueryParams({ heroId, outcome, party, page }: ProfileQuery) {
  return {
    ...(heroId ? { heroId } : {}),
    ...(outcome ? { outcome } : {}),
    ...(party ? { party } : {}),
    ...(page > 1 ? { page: String(page) } : {}),
  };
}

// Only public handles identify teammates. Never promote legacy player IDs to links.
export function publicRun({
  heroId,
  outcome,
  finalFloor,
  xp,
  endedAt,
  partySize,
  teammates,
}: RankingRun): RankingRun {
  return {
    heroId,
    outcome,
    finalFloor,
    xp,
    endedAt,
    partySize,
    teammates: teammates
      ?.filter(({ publicHandle }) =>
        typeof publicHandle === "string" &&
        publicHandle.length <= 32 &&
        validProfileRef(publicHandle),
      )
      .map(({ heroName, publicHandle }) => ({ heroName, publicHandle })),
  };
}

// The complete async-data state is serialized into HTML. Keep only the public fields.
export function publicProfile(raw: PlayerProfile): PlayerProfile {
  return {
    displayName: raw.displayName,
    bossesCovered: raw.bossesCovered,
    publicHandle: raw.publicHandle,
    newGamePlusLevel: raw.newGamePlusLevel,
    completedSessionCount: raw.completedSessionCount,
    isDemo: raw.isDemo,
    page: raw.page,
    pageSize: raw.pageSize,
    totalCount: raw.totalCount,
    heroes: raw.heroes.map(
      ({
        heroId,
        name,
        className,
        level,
        totalXp,
        rank,
        runs,
        victories,
        bossesDefeated,
      }) => ({
        heroId,
        name,
        className,
        level,
        totalXp,
        rank,
        runs,
        victories,
        bossesDefeated,
      }),
    ),
    runs: raw.runs.map(publicRun),
  };
}
