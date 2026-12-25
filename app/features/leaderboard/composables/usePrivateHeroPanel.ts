import { ref, shallowRef, watch, type WatchSource } from "vue";
import { GatewayError } from "~/shared/utils/gateway";
import { REQUEST_TIMEOUT_MS, useHeroPanelRefresh } from "./useHeroPanelRefresh";

/** One request at a time. Only a temporary failure on the same panel can retain data. */
export function usePrivateHeroPanel<T>(
  identity: WatchSource,
  read: (signal: AbortSignal) => Promise<T>,
) {
  const result = shallowRef<T>();
  const failed = ref(false);
  const busy = ref(true);
  let request: AbortController | null = null;

  function cancel() {
    request?.abort();
    request = null;
  }

  async function load() {
    cancel();
    const current = new AbortController();
    request = current;
    const timeout = setTimeout(() => current.abort(), REQUEST_TIMEOUT_MS);
    failed.value = false;
    busy.value = true;
    try {
      const response = await read(current.signal);
      current.signal.throwIfAborted();
      if (request === current) result.value = response;
    } catch (error) {
      if (request !== current) return;
      if (!(error instanceof GatewayError && error.isOutcomeUncertain))
        result.value = undefined;
      failed.value = true;
    } finally {
      clearTimeout(timeout);
      if (request === current) busy.value = false;
    }
  }

  watch(identity, () => {
    result.value = undefined;
    void load();
  });
  useHeroPanelRefresh(load, () => !busy.value && !!result.value, cancel);
  return { result, failed, busy, load };
}
