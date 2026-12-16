/**
 * Hero statistics page state (decision D3): loading, ready or error, re-read on
 * every visit, no client cache. A hero who never played is READY with zeros.
 */
import {
  getCurrentInstance,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  type MaybeRefOrGetter,
} from "vue";
import { GatewayError } from "~/shared/utils/gateway";
import { useLeaderboardApi } from "../api/leaderboardApi";
import {
  formatConsolidationAge,
  groupHeroStatistics,
} from "../statisticsRules";
import {
  LoadStatus,
  type ConsolidationInfo,
  type StatisticGroup,
} from "../types";
import { describeLoadError } from "./loadError";
import type { LoaderOptions } from "./loaderOptions";

const REFRESH_INTERVAL_MS = 30_000;
const REQUEST_TIMEOUT_MS = 15_000;

export function useHeroStatistics(
  playerId: MaybeRefOrGetter<string>,
  heroId: MaybeRefOrGetter<string>,
  options: LoaderOptions = {},
) {
  const api = options.api ?? useLeaderboardApi({ authenticated: true });
  const now = options.now ?? (() => new Date());

  const status = ref<LoadStatus>(LoadStatus.LOADING);
  const groups = ref<StatisticGroup[]>([]);
  const consolidation = ref<ConsolidationInfo | null>(null);
  const isDemo = ref(false);
  const errorMessage = ref("");
  let controller: AbortController | null = null;

  async function load(): Promise<void> {
    controller?.abort();
    const current = new AbortController();
    controller = current;
    const timeout = setTimeout(() => current.abort(), REQUEST_TIMEOUT_MS);
    if (status.value !== LoadStatus.READY) {
      status.value = LoadStatus.LOADING;
      errorMessage.value = "";
    }

    try {
      const response = await api.getHeroStatistics(
        toValue(playerId),
        toValue(heroId),
        current.signal,
      );
      if (controller !== current) return;
      groups.value = groupHeroStatistics(response);
      isDemo.value = response?.isDemo === true;
      consolidation.value = {
        consolidatedAt: response?.consolidatedAt ?? null,
        label: formatConsolidationAge(response?.consolidatedAt, now()),
        isConsolidating: response?.isConsolidating === true,
      };
      errorMessage.value = "";
      status.value = LoadStatus.READY;
    } catch (cause) {
      if (controller !== current) return;
      errorMessage.value = describeLoadError(cause);
      if (
        status.value === LoadStatus.READY &&
        cause instanceof GatewayError &&
        cause.isOutcomeUncertain
      ) {
        return;
      }
      status.value = LoadStatus.ERROR;
    } finally {
      clearTimeout(timeout);
      if (controller === current) controller = null;
    }
  }

  if (getCurrentInstance() && options.immediate !== false) {
    let timer: number;
    function refresh() {
      if (!document.hidden && !controller && status.value === LoadStatus.READY) {
        void load();
      }
    }

    onMounted(() => {
      void load();
      timer = window.setInterval(refresh, REFRESH_INTERVAL_MS);
      document.addEventListener("visibilitychange", refresh);
    });
    onBeforeUnmount(() => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      controller?.abort();
      controller = null;
    });
  }

  return {
    status,
    groups,
    consolidation,
    isDemo,
    errorMessage,
    load,
    retry: load,
  };
}
