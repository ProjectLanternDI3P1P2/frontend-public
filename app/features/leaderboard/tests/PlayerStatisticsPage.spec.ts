import { flushPromises, mount } from "@vue/test-utils";
import { ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import type { AuthUser } from "~/features/auth/types";
import { GatewayError } from "~/shared/utils/gateway";
import HeroStatisticsView from "../components/HeroStatisticsView.vue";
import type { HeroAchievementsResponse, HeroStatisticsResponse, PlayerHero } from "../types";
import PlayerStatisticsPage from "~/pages/leaderboard/statistics.vue";
import { apiStub, heroStatistics } from "./fixtures/leaderboardFixtures";

const { useAuth, useLeaderboardApi } = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useLeaderboardApi: vi.fn(),
}));

vi.mock("~/features/auth/composables/useAuth", () => ({ useAuth }));
vi.mock("../api/leaderboardApi", () => ({ useLeaderboardApi }));

afterEach(() => {
  window.history.replaceState(null, "", "/");
  vi.useRealTimers();
  vi.restoreAllMocks();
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
    expect(page.get("output").text()).toBe("Checking your session…");
    expect(page.get("a").attributes("href")).toBe("/leaderboard");
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();

    ready.value = true;
    await flushPromises();
    expect(page.text()).toContain("Sign in to view your heroes");
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();

    expect(api.getHeroAchievements).not.toHaveBeenCalled();
    expect(api.getPlayerAchievements).not.toHaveBeenCalled();
    expect(api.getHeroExplorer).not.toHaveBeenCalled();
    user.value = { id: "player-1", username: "demo" };
    await flushPromises();
    expect(api.listPlayerHeroes).toHaveBeenCalledOnce();
    expect(api.getHeroStatistics).toHaveBeenCalledWith(
      "me",
      "selected",
      expect.anything(),
    );

    expect(api.getHeroAchievements).toHaveBeenCalledWith("selected", expect.anything());
    expect(api.getHeroExplorer).toHaveBeenCalledWith("selected", 1, expect.anything());
    expect(page.get("#statistics-explorer, #achievement-title").attributes("id"))
      .toBe("statistics-explorer");
    expect(api.getPlayerAchievements).toHaveBeenCalledOnce();
    const accountRead = api.getPlayerAchievements.mock.calls[0]?.[0];
    const firstCatalogue = api.getHeroExplorer.mock.calls[0]?.[2];
    const firstRequest = api.getHeroAchievements.mock.calls[0]?.[1];
    await page.get("select#statistics-hero").setValue("first");
    await flushPromises();
    expect(api.getHeroStatistics).toHaveBeenLastCalledWith(
      "me",
      "first",
      expect.anything(),
    );
    expect(page.find('[data-statistic="games_played"]').exists()).toBe(true);

    expect(firstRequest?.aborted).toBe(true);
    expect(firstCatalogue?.aborted).toBe(true);
    expect(api.getHeroExplorer).toHaveBeenLastCalledWith("first", 1, expect.anything());
    expect(api.getHeroAchievements).toHaveBeenLastCalledWith("first", expect.anything());
    const secondRequest = api.getHeroAchievements.mock.calls[1]?.[1];
    expect(api.getPlayerAchievements).toHaveBeenCalledOnce();
    expect(accountRead?.aborted).toBe(false);
    user.value = null;
    await flushPromises();
    expect(accountRead?.aborted).toBe(true);
    expect(secondRequest?.aborted).toBe(true);
    expect(api.getHeroExplorer.mock.calls[1]?.[2]?.aborted).toBe(true);
    expect(page.find("#statistics-explorer").exists()).toBe(false);
    expect(page.find(".achievements").exists()).toBe(false);
    expect(page.find("#statistics-hero").exists()).toBe(false);
    expect(page.find('[data-statistic="games_played"]').exists()).toBe(false);
  } finally {
    page.unmount();
  }
});

it.each(["?section=achievements", "#achievement-title"])(
  "puts achievements first after sign-in and roster loading for %s", async (suffix) => {
    window.history.replaceState(null, "", "/leaderboard/statistics");
    vi.stubGlobal("useSeoMeta", vi.fn());
    const user = ref<AuthUser | null>(null);
    useAuth.mockReturnValue({ ready: ref(true), user });
    const roster = Promise.withResolvers<PlayerHero[]>();
    const api = apiStub();
    api.listPlayerHeroes.mockReturnValue(roster.promise);
    api.getHeroAchievements.mockResolvedValue({
      asOf: null,
      items: [{
        achievementId: "dungeons_completed", version: 1, label: "Retour victorieux",
        statKey: "dungeons_completed", target: 1, value: 0, complete: true,
        retired: false, grantedAt: null, unlockRate: null,
      }],
    });
    useLeaderboardApi.mockReturnValue(api);
    const page = mount(PlayerStatisticsPage, { global: { stubs: ["NuxtLink"] } });
    try {
      expect(api.listPlayerHeroes).not.toHaveBeenCalled();
      user.value = { id: "player-1", username: "demo" };
      await flushPromises();
      expect(page.text()).toContain("Loading your heroes");
      expect(api.getHeroAchievements).not.toHaveBeenCalled();
      // Nuxt restores the full address after hydrating the prerendered page.
      window.history.replaceState(null, "", "/leaderboard/statistics" + suffix);
      roster.resolve([{ id: "selected", name: "Aria", isSelected: true }]);
      await flushPromises();
      expect(page.get(".player-statistics__toolbar + *").classes()).toContain("achievements");
      expect(page.get(".achievements__list").text()).toContain("Victorious return");
      expect(page.findAll("#achievement-title")).toHaveLength(1);
      expect(page.find(".consolidation-status").exists()).toBe(true);
      expect(page.find("#statistics-explorer").exists()).toBe(true);
      expect(api.getHeroAchievements).toHaveBeenCalledOnce();
    } finally {
      page.unmount();
    }
  },
);

it.each([
  ["combats_won", false],
  ["lobbies_joined", false],
  ["lobbies_joined", true],
  ["dungeons_started", false],
  ["runs_solo", false],
  ["runs_in_party", false],
  ["games_completed", false],
  ["dungeons_completed", false],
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

it("shows the six all-time counters without inventing complementary statistics", async () => {
  const api = apiStub();
  const values = {
    lobbies_joined: 40,
    games_completed: 28,
    dungeons_started: 30,
    dungeons_completed: 9,
    runs_solo: 30,
    runs_in_party: 0,
  };
  api.getHeroStatistics.mockResolvedValue(heroStatistics({
    statistics: Object.entries(values).map(([key, value]) => ({ key, value })),
  }));
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroStatisticsView, { props: { heroId: "hero-1" } });
  await flushPromises();
  expect(view.findAll("[data-statistic]")).toHaveLength(6);
  expect(view.get(".consolidation-status").text()).toContain("All time");
  for (const [key, value] of Object.entries(values)) {
    expect(view.get(`[data-statistic="${key}"] .ui-stat__value`).text()).toBe(String(value));
  }
  view.unmount();
});

it("keeps the previous match visible until the next complete result arrives", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  const api = apiStub();
  const next = Promise.withResolvers<HeroStatisticsResponse>();
  const first = heroStatistics({
    isConsolidating: true,
    statistics: [{ key: "games_completed", value: 1 }],
  });
  api.getHeroStatistics
    .mockResolvedValueOnce(first)
    .mockReturnValueOnce(next.promise)
    .mockResolvedValueOnce(
      heroStatistics({ statistics: [{ key: "games_completed", value: 2 }] }),
    );
  useLeaderboardApi.mockReturnValue(api);

  const view = mount(HeroStatisticsView, { props: { heroId: first.heroId } });
  const count = '[data-statistic="games_completed"] .ui-stat__value';
  try {
    await flushPromises();
    expect(view.get(count).text()).toBe("1");
    await vi.advanceTimersByTimeAsync(30_000);
    document.dispatchEvent(new Event("visibilitychange"));
    expect(api.getHeroStatistics).toHaveBeenCalledTimes(2);
    expect(view.get(count).text()).toBe("1");
    expect(view.get("output").text()).toContain("being consolidated");

    next.reject(new GatewayError(503, { code: "DOWN", message: "Offline" }));
    await flushPromises();
    expect(view.get(count).text()).toBe("1");
    expect(view.text()).toContain("Refresh failed");

    await vi.advanceTimersByTimeAsync(30_000);
    expect(view.get(count).text()).toBe("2");
    expect(view.text()).not.toContain("Refresh failed");
    expect(view.text()).not.toContain("being consolidated");
  } finally {
    view.unmount();
  }
});

it("resumes reading the active hero on return and stops on unmount", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const api = apiStub();
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroStatisticsView, { props: { heroId: "selected" } });
  try {
    await flushPromises();
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(api.getHeroStatistics).toHaveBeenCalledOnce();

    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    await flushPromises();
    expect(api.getHeroStatistics).toHaveBeenCalledTimes(2);
    expect(api.getHeroStatistics).toHaveBeenLastCalledWith(
      "me",
      "selected",
      expect.any(AbortSignal),
    );
  } finally {
    view.unmount();
  }
  document.dispatchEvent(new Event("visibilitychange"));
  await vi.advanceTimersByTimeAsync(30_000);
  expect(api.getHeroStatistics).toHaveBeenCalledTimes(2);
});

const account = {
  asOf: null,
  items: [{
    achievementId: "player-award",
    statKey: "classes_with_win",
    scope: "player" as const,
    version: 1,
    label: "Maître des trois classes",
    labelEn: "Master of three classes",
    conditionEn: "Win a dungeon with each class.",
    classProgress: [],
    value: null,
    target: 3,
    complete: false,
    grantedAt: null,
    retired: false,
    unlockRate: null,
  }],
};

it.each(["empty", "error", "pending"])(
  "offers account achievements with a roster that is %s",
  async (state) => {
    vi.stubGlobal("useSeoMeta", vi.fn());
    useAuth.mockReturnValue({ ready: ref(true), user: ref({ id: "owner" }) });
    const api = apiStub();
    const roster = Promise.withResolvers<PlayerHero[]>();
    if (state === "pending") api.listPlayerHeroes.mockReturnValue(roster.promise);
    if (state === "error") api.listPlayerHeroes.mockRejectedValue(new Error("No roster"));
    api.getPlayerAchievements.mockResolvedValue(account);
    useLeaderboardApi.mockReturnValue(api);

    const page = mount(PlayerStatisticsPage, { global: { stubs: ["NuxtLink"] } });
    try {
      await flushPromises();
      expect(api.getHeroExplorer).not.toHaveBeenCalled();
      expect(api.getHeroStatistics).not.toHaveBeenCalled();
      expect(api.getHeroAchievements).not.toHaveBeenCalled();
      expect(page.get('[data-scope="hero"]').attributes("disabled")).toBeDefined();
      expect(page.get('[data-scope="player"]').attributes("aria-pressed")).toBe("true");
      expect(page.get("li h3").text()).toBe("Master of three classes");
      expect(page.get("li").text()).toContain("Progress unavailable");
      if (state === "pending") {
        await page.get('[data-scope="player"]').trigger("click");
        await page.get("#achievement-search").setValue("dungeon");
        roster.resolve([{ id: "new", name: "Aria", isSelected: true }]);
        await flushPromises();
        expect(page.get<HTMLInputElement>("#achievement-search").element.value).toBe("dungeon");
        expect(page.get('[data-scope="player"]').attributes("aria-pressed")).toBe("true");
      }
      expect(api.getPlayerAchievements).toHaveBeenCalledOnce();
    } finally {
      page.unmount();
    }
  },
);

function mountNewAccount(status = 403) {
  vi.stubGlobal("useSeoMeta", vi.fn());
  const user = ref<AuthUser | null>({ id: "new", username: "new" });
  useAuth.mockReturnValue({ ready: ref(true), user });
  const api = apiStub();
  const roster = Promise.withResolvers<PlayerHero[]>();
  api.listPlayerHeroes.mockReturnValue(roster.promise);
  const denied = new GatewayError(status, { code: "ERROR", message: "Unavailable" });
  api.getPlayerAchievements.mockRejectedValueOnce(denied).mockResolvedValue(account);
  useLeaderboardApi.mockReturnValue(api);
  const page = mount(PlayerStatisticsPage, { global: { stubs: ["NuxtLink"] } });
  return { api, page, roster, denied, user };
}

it("retries the first forbidden journal read after Player creates an empty profile", async () => {
  const { api, page, roster } = mountNewAccount();
  try {
    await flushPromises();
    expect(api.getPlayerAchievements).toHaveBeenCalledOnce();
    expect(page.text()).toContain("Loading achievements");
    expect(page.text()).not.toContain("Retry");
    roster.resolve([]);
    await flushPromises();
    expect(api.getPlayerAchievements).toHaveBeenCalledTimes(2);
    expect(page.get("li h3").text()).toBe("Master of three classes");
    expect(api.listPlayerHeroes).toHaveBeenCalledOnce();
  } finally {
    page.unmount();
  }
});

it.each([401, 503])("keeps the normal error state for an initial HTTP %i", async (status) => {
  const { api, page, roster } = mountNewAccount(status);
  try {
    await flushPromises();
    expect(page.text()).toContain("Achievements could not be loaded");
    roster.resolve([]);
    await flushPromises();
    expect(api.getPlayerAchievements).toHaveBeenCalledOnce();
  } finally {
    page.unmount();
  }
});

it("stops after one automatic retry if Player resolves but the journal stays forbidden", async () => {
  const { api, page, roster, denied } = mountNewAccount();
  try {
    api.getPlayerAchievements.mockRejectedValue(denied);
    roster.resolve([]);
    await flushPromises();
    expect(page.text()).toContain("Achievements could not be loaded");
    expect(api.getPlayerAchievements).toHaveBeenCalledTimes(2);
    await page.get(".achievements .leaderboard-load-state button").trigger("click");
    await flushPromises();
    expect(api.getPlayerAchievements).toHaveBeenCalledTimes(3);
  } finally {
    page.unmount();
  }
});

it.each(["failed roster", "sign-out"])("does not retry the denied journal after %s", async (reason) => {
  const { api, page, roster, user } = mountNewAccount();
  try {
    await flushPromises();
    if (reason === "sign-out") {
      user.value = null;
      await flushPromises();
      roster.resolve([]);
    } else {
      roster.reject(new Error("No roster"));
    }
    await flushPromises();
    expect(api.getPlayerAchievements).toHaveBeenCalledOnce();
    expect(page.text()).not.toContain("Master of three classes");
  } finally {
    page.unmount();
  }
});

it("forgets account filters and ignores a late achievement reply after a change of identity", async () => {
  vi.stubGlobal("useSeoMeta", vi.fn());
  const user = ref({ id: "first" });
  useAuth.mockReturnValue({ ready: ref(true), user });
  const api = apiStub();
  const late = Promise.withResolvers<HeroAchievementsResponse>();
  api.getPlayerAchievements
    .mockResolvedValueOnce(account)
    .mockReturnValueOnce(late.promise)
    .mockResolvedValueOnce({ ...account, items: [{ ...account.items[0]!, labelEn: "Final account" }] });
  useLeaderboardApi.mockReturnValue(api);
  const page = mount(PlayerStatisticsPage, { global: { stubs: ["NuxtLink"] } });
  try {
    await flushPromises();
    await page.get("#achievement-search").setValue("master");
    user.value = { id: "second" };
    await flushPromises();
    expect(page.text()).not.toContain("Master of three classes");
    expect(page.text()).toContain("Loading achievements");
    user.value = { id: "last" };
    await flushPromises();
    expect(api.getPlayerAchievements.mock.calls[1]?.[0]?.aborted).toBe(true);
    late.resolve(account);
    await flushPromises();
    expect(page.get("li h3").text()).toBe("Final account");
    expect(page.get<HTMLInputElement>("#achievement-search").element.value).toBe("");
    expect(page.text()).not.toContain("Master of three classes");
  } finally {
    page.unmount();
  }
});
