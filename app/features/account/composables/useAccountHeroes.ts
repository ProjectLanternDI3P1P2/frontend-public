import { computed, onBeforeMount, onScopeDispose, ref, shallowRef } from "vue";
import { useLeaderboardApi } from "~/features/leaderboard/api/leaderboardApi";
import { describeLoadError } from "~/features/leaderboard/composables/loadError";
import { LoadStatus, type PlayerHero } from "~/features/leaderboard/types";

export function useAccountHeroes() {
  const api = useLeaderboardApi({ authenticated: true });
  const heroes = shallowRef<PlayerHero[]>([]);
  const status = ref(LoadStatus.LOADING);
  const errorMessage = ref("");
  const heroId = ref("");
  const defaultHeroId = computed(() =>
    heroes.value.find(({ isSelected }) => isSelected)?.id ?? heroes.value[0]?.id ?? "",
  );
  const heroOptions = computed(() =>
    heroes.value.map(({ id, name }) => ({ value: id, label: name })),
  );
  const controller = new AbortController();

  async function load(): Promise<boolean> {
    status.value = LoadStatus.LOADING;
    try {
      const roster = await api.listPlayerHeroes(controller.signal);
      if (controller.signal.aborted) return false;
      heroes.value = roster;
      heroId.value = defaultHeroId.value;
      status.value = roster.length ? LoadStatus.READY : LoadStatus.EMPTY;
      return true;
    } catch (cause) {
      if (controller.signal.aborted) return false;
      errorMessage.value = describeLoadError(cause);
      status.value = LoadStatus.ERROR;
      return false;
    }
  }

  // The initial roster request also creates the Player profile on first sign-in.
  const initialRoster = shallowRef<Promise<boolean>>();
  onBeforeMount(() => { initialRoster.value = load(); });
  onScopeDispose(() => controller.abort());

  return { heroId, defaultHeroId, heroOptions, status, errorMessage, initialRoster, load };
}
