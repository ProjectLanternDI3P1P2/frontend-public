import { computed, type Ref } from "vue";
import { useLeaderboardApi } from "../api/leaderboardApi";
import { LoadStatus, type PublicRankingResponse } from "../types";
import { GENERIC_LOAD_ERROR } from "./loadError";

export function usePublicRanking(page: Readonly<Ref<number>>) {
  const api = useLeaderboardApi();
  const event = useRequestEvent();

  // Capture the data in the public HTML and reuse the payload on hydration.
  const { data, status, error, refresh } = useAsyncData(
    () => `leaderboard-public-${page.value}`,
    async (_app, { signal }): Promise<PublicRankingResponse> => {
      try {
        return await api.getPublicRanking(page.value, signal);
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

  return {
    ranking: data,
    status: loadStatus,
    errorMessage: GENERIC_LOAD_ERROR,
    retry: refresh,
  };
}
