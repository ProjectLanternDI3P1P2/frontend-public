import { onBeforeUnmount, onMounted } from "vue";

export const REQUEST_TIMEOUT_MS = 15_000;
const REFRESH_INTERVAL_MS = 30_000;

/** Keep private panels on the same cadence while allowing independent failures. */
export function useHeroPanelRefresh(
  load: () => Promise<void>,
  canRefresh: () => boolean,
  cancel: () => void,
) {
  let timer: number;
  function refresh() {
    if (!document.hidden && canRefresh()) void load();
  }

  onMounted(() => {
    void load();
    timer = window.setInterval(refresh, REFRESH_INTERVAL_MS);
    document.addEventListener("visibilitychange", refresh);
  });
  onBeforeUnmount(() => {
    window.clearInterval(timer);
    document.removeEventListener("visibilitychange", refresh);
    cancel();
  });
}
