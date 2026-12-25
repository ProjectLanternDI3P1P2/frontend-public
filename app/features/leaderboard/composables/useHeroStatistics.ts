/**
 * Hero statistics page state (decision D3): loading, ready or error, re-read on
 * every visit, no client cache. Only counters explicitly published by the server are displayed.
 */
import {
  getCurrentInstance,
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
import { REQUEST_TIMEOUT_MS, useHeroPanelRefresh } from "./useHeroPanelRefresh";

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
      groups.value = [];
      consolidation.value = null;
      isDemo.value = false;
      status.value = LoadStatus.ERROR;
    } finally {
      clearTimeout(timeout);
      if (controller === current) controller = null;
    }
  }

  if (getCurrentInstance() && options.immediate !== false) {
    useHeroPanelRefresh(
      load,
      () => !controller && status.value === LoadStatus.READY,
      () => {
        controller?.abort();
        controller = null;
      },
    );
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
