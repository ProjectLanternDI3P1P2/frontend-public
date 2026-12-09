import { computed, type Ref } from "vue";
import {
  toRankingRequestQuery,
  useLeaderboardApi,
} from "../api/leaderboardApi";
import { LoadStatus, type RankingQuery } from "../types";
import { GENERIC_LOAD_ERROR } from "./loadError";

export function usePublicRanking(query: Readonly<Ref<RankingQuery>>) {
  const api = useLeaderboardApi();
  const event = useRequestEvent();

  // Capture the data in the public HTML and reuse the payload on hydration.
  const { data, status, error, refresh } = useAsyncData(
    () =>
      `leaderboard-public-${JSON.stringify(toRankingRequestQuery(query.value))}`,
    async (_app, { signal }) => {
      try {
        const request = query.value;
        const ranking = await api.getPublicRanking(request, signal);
        return { ...ranking, period: request.period, sort: request.sort };
      } catch {
        if (event) setResponseStatus(event, 503);
        throw createError({
          statusCode: 503,
          statusMessage: "Ranking unavailable",
        });
      }
    },
  );

  const loadStatus = computed(() => {
    if (status.value === "pending" || status.value === "idle")
      return LoadStatus.LOADING;
    if (error.value) return LoadStatus.ERROR;
    return data.value?.totalCount ? LoadStatus.READY : LoadStatus.EMPTY;
  });

  // A new Nuxt data key can be empty until its request finishes.
  const ranking = computed<typeof data.value>(
    (previous) => data.value ?? previous,
  );

  return {
    ranking,
    status: loadStatus,
    errorMessage: GENERIC_LOAD_ERROR,
    retry: refresh,
  };
}
