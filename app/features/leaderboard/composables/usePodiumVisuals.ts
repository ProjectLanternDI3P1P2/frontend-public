import { onBeforeUnmount, onMounted, shallowRef, watch, type Ref } from "vue";
import { useLeaderboardApi } from "../api/leaderboardApi";
import type {
  PublicRankingEntry,
  RankingHeroVisual,
  RankingQuery,
} from "../types";
import { REQUEST_TIMEOUT_MS } from "./useHeroPanelRefresh";

const REFRESH_INTERVAL_MS = 30_000;

/** Revalidate portraits without replacing the displayed ranking publication. */
export function usePodiumVisuals(
  query: Readonly<Ref<RankingQuery>>,
  podium: Readonly<Ref<PublicRankingEntry[]>>,
) {
  const api = useLeaderboardApi();
  const visuals = shallowRef<ReadonlyMap<string, RankingHeroVisual>>(new Map());
  let request: AbortController | undefined;
  let timer: number;

  function reset(): void {
    request?.abort();
    request = undefined;
    visuals.value = new Map();
  }

  async function refresh(): Promise<void> {
    if (
      document.hidden ||
      request ||
      query.value.page !== 1 ||
      !podium.value.length
    )
      return;

    const current = new AbortController();
    request = current;
    const timeout = window.setTimeout(() => current.abort(), REQUEST_TIMEOUT_MS);
    const heroIds = new Set(podium.value.map(({ heroId }) => heroId));
    try {
      const { entries } = await api.getPublicRanking(
        { ...query.value, pageSize: heroIds.size },
        current.signal,
      );
      if (current.signal.aborted) return;

      const updated = new Map(visuals.value);
      for (const { heroId, visual } of entries) {
        if (heroIds.has(heroId) && visual?.equipment != null) {
          updated.set(heroId, visual);
        }
      }
      visuals.value = updated;
    } catch {
      // Keep the last confirmed loadout when the background request fails.
    } finally {
      window.clearTimeout(timeout);
      if (request === current) request = undefined;
    }
  }

  function revalidate(): void {
    void refresh();
  }

  watch([query, podium], reset, { flush: "sync" });
  onMounted(() => {
    timer = window.setInterval(revalidate, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", revalidate);
    window.addEventListener("focus", revalidate);
  });
  onBeforeUnmount(() => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", revalidate);
    window.removeEventListener("focus", revalidate);
    reset();
  });
  return visuals;
}
