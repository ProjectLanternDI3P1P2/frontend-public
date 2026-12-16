import {
  computed,
  onScopeDispose,
  ref,
  shallowRef,
  watch,
  type Ref,
} from "vue";
import { useLeaderboardApi } from "../api/leaderboardApi";
import {
  describeLoadError,
  INVALID_SORT_ERROR,
  isRejectedSort,
} from "./loadError";
import {
  LoadStatus,
  type LeaderboardApi,
  type RankingQuery,
  type RankingResponse,
} from "../types";

/** Personal ranking data stays in this component scope and is discarded on session changes. */
export function useLeaderboard(
  playerId: Readonly<Ref<string | null>>,
  query: Readonly<Ref<RankingQuery>>,
  api: Pick<LeaderboardApi, "getRanking"> = useLeaderboardApi({
    authenticated: true,
  }),
) {
  const ranking = shallowRef<
    (RankingResponse & Pick<RankingQuery, "period" | "sort">) | null
  >(null);
  const status = ref(LoadStatus.LOADING);
  const errorMessage = ref("");
  let controller: AbortController | null = null;

  function cancel(): void {
    controller?.abort();
    controller = null;
  }

  async function load(): Promise<void> {
    cancel();
    if (!playerId.value) return;

    const current = new AbortController();
    controller = current;
    status.value = LoadStatus.LOADING;
    errorMessage.value = "";

    try {
      const request = query.value;
      const response = await api.getRanking(request, current.signal);
      if (current.signal.aborted) return;
      ranking.value = {
        ...response,
        period: request.period,
        sort: request.sort,
      };
      status.value = response.totalCount ? LoadStatus.READY : LoadStatus.EMPTY;
    } catch (cause) {
      if (current.signal.aborted) return;
      errorMessage.value = isRejectedSort(cause, query.value.sort)
        ? INVALID_SORT_ERROR
        : describeLoadError(cause);
      status.value = LoadStatus.ERROR;
    }
  }

  watch(
    playerId,
    () => {
      cancel();
      ranking.value = null;
      status.value = LoadStatus.LOADING;
      errorMessage.value = "";
    },
    { flush: "sync" },
  );

  // Ignore route updates that leave the effective ranking query unchanged.
  const key = computed(() => JSON.stringify(query.value));
  watch([playerId, key], load, { immediate: true });
  onScopeDispose(cancel);

  return { ranking, status, errorMessage, retry: load };
}
