import { flushPromises, mount } from "@vue/test-utils";
import { ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import type { AuthUser } from "~/features/auth/types";
import PlayerStatisticsPage from "~/pages/leaderboard/statistics.vue";
import { apiStub, heroStatistics } from "./fixtures/leaderboardFixtures";

const { useAuth, useLeaderboardApi } = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useLeaderboardApi: vi.fn(),
}));

vi.mock("~/features/auth/composables/useAuth", () => ({ useAuth }));
vi.mock("../api/leaderboardApi", () => ({ useLeaderboardApi }));

afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

it("loads the selected hero on the statistics page only while signed in", async () => {
  const ready = ref(false);
  const user = ref<AuthUser | null>(null);
  useAuth.mockReturnValue({ ready, user });
  vi.stubGlobal("useSeoMeta", vi.fn());
  const api = apiStub();
  api.listPlayerHeroes.mockResolvedValue([
    { id: "first", name: "First hero", isSelected: false },
    { id: "selected", name: "Selected hero", isSelected: true },
  ]);
  useLeaderboardApi.mockReturnValue(api);

  const page = mount(PlayerStatisticsPage, {
    global: {
      stubs: {
        NuxtLink: { props: ["to"], template: '<a :href="to"><slot /></a>' },
      },
    },
  });
  try {
    expect(page.get("h1").text()).toBe("My hero statistics");
    expect(page.get("a").attributes("href")).toBe("/leaderboard");
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();

    ready.value = true;
    await flushPromises();
    expect(page.text()).toContain("Sign in to view your heroes");
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();

    user.value = { id: "player-1", username: "demo" };
    await flushPromises();
    expect(api.listPlayerHeroes).toHaveBeenCalledOnce();
    expect(api.getHeroStatistics).toHaveBeenCalledWith(
      "me",
      "selected",
      expect.anything(),
    );

    await page.get("select#statistics-hero").setValue("first");
    await flushPromises();
    expect(api.getHeroStatistics).toHaveBeenLastCalledWith(
      "me",
      "first",
      expect.anything(),
    );
    expect(page.find('[data-statistic="games_played"]').exists()).toBe(true);

    user.value = null;
    await flushPromises();
    expect(page.find("#statistics-hero").exists()).toBe(false);
    expect(page.find('[data-statistic="games_played"]').exists()).toBe(false);
  } finally {
    page.unmount();
  }
});

it.each([
  ["lobbies_joined", false],
  ["lobbies_joined", true],
  ["dungeons_started", false],
])("displays a reported %s zero (demo %s)", async (key, isDemo) => {
  useAuth.mockReturnValue({
    ready: ref(true),
    user: ref<AuthUser>({ id: "player-1", username: "demo" }),
  });
  vi.stubGlobal("useSeoMeta", vi.fn());
  const api = apiStub();
  api.listPlayerHeroes.mockResolvedValue([
    { id: "joined", name: "Joined hero", isSelected: true },
    { id: "unplayed", name: "Unplayed hero", isSelected: false },
  ]);
  api.getHeroStatistics.mockImplementation(async (_playerId, heroId) =>
    heroStatistics({
      heroId,
      isDemo,
      statistics: [{ key, value: heroId === "joined" ? 3 : 0 }],
    }),
  );
  useLeaderboardApi.mockReturnValue(api);

  const page = mount(PlayerStatisticsPage, { global: { stubs: ["NuxtLink"] } });
  const count = `[data-statistic="${key}"] .ui-stat__value`;
  try {
    await flushPromises();
    expect(page.get(count).text()).toBe("3");

    await page.get("select#statistics-hero").setValue("unplayed");
    await flushPromises();
    expect(page.get(count).text()).toBe("0");
    expect(page.findAll("[data-statistic]")).toHaveLength(1);
    expect(page.text().includes("demonstration data")).toBe(isDemo);
  } finally {
    page.unmount();
  }
});
