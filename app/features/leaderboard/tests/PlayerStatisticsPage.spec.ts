import { flushPromises, mount } from "@vue/test-utils";
import { ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import type { AuthUser } from "~/features/auth/types";
import type { HeroExplorerResponse } from "../types";
import PlayerStatisticsPage from "~/pages/account/statistics.vue";
import { apiStub } from "./fixtures/leaderboardFixtures";

const { useAuth, useLeaderboardApi } = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useLeaderboardApi: vi.fn(),
}));

vi.mock("~/features/auth/composables/useAuth", () => ({ useAuth }));
vi.mock("../api/leaderboardApi", () => ({ useLeaderboardApi }));

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

it("loads the signed-in hero inside the filters and keeps achievements on their own page", async () => {
  const ready = ref(false);
  const user = ref<AuthUser | null>(null);
  useAuth.mockReturnValue({ ready, user });
  vi.stubGlobal("useSeoMeta", vi.fn());
  const api = apiStub();
  api.listPlayerHeroes.mockResolvedValue([
    { id: "first", name: "First hero", isSelected: false },
    { id: "selected", name: "Selected hero", isSelected: true },
  ]);
  api.getHeroExplorer.mockImplementation(async (heroId, category): Promise<HeroExplorerResponse> => ({
    heroId, category, asOf: null, items: [],
  }));
  useLeaderboardApi.mockReturnValue(api);

  const page = mount(PlayerStatisticsPage);
  try {
    expect(page.get("h1").text()).toBe("My hero statistics");
    expect(page.get("output").text()).toBe("Checking your session…");
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();

    ready.value = true;
    await flushPromises();
    expect(page.text()).toContain("Sign in to view your hero statistics");
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();

    user.value = { id: "player-1", username: "demo" };
    await flushPromises();
    expect(api.listPlayerHeroes).toHaveBeenCalledOnce();
    expect(api.getHeroExplorer).toHaveBeenCalledWith("selected", 1, expect.any(AbortSignal));
    expect(api.getHeroStatistics).not.toHaveBeenCalled();
    expect(api.getHeroAchievements).not.toHaveBeenCalled();
    expect(api.getPlayerAchievements).not.toHaveBeenCalled();
    const firstRequest = api.getHeroExplorer.mock.calls[0]?.[2];
    const clear = page.get<HTMLButtonElement>(".ui-filter-bar__clear");
    const hero = page.get<HTMLSelectElement>(".ui-filter-bar #statistics-hero");
    expect(hero.element.value).toBe("selected");
    expect(clear.element.disabled).toBe(true);

    await hero.setValue("first");
    await flushPromises();
    expect(firstRequest?.aborted).toBe(true);
    expect(api.getHeroExplorer).toHaveBeenLastCalledWith("first", 1, expect.any(AbortSignal));
    expect(clear.element.disabled).toBe(false);
    await clear.trigger("click");
    await flushPromises();
    expect(hero.element.value).toBe("selected");
    expect(clear.element.disabled).toBe(true);

    const latestRequest = api.getHeroExplorer.mock.lastCall?.[2];
    user.value = null;
    await flushPromises();
    expect(latestRequest?.aborted).toBe(true);
    expect(page.find("#statistics-explorer").exists()).toBe(false);
  } finally {
    page.unmount();
  }
});
