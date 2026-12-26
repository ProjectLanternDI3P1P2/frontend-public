import { flushPromises, mount } from "@vue/test-utils";
import { ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import type { AuthUser } from "~/features/auth/types";
import { GatewayError } from "~/shared/utils/gateway";
import type { HeroAchievementsResponse, PlayerHero } from "../types";
import AchievementsPage from "~/pages/account/achievements.vue";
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

const account = {
  asOf: null,
  items: [{
    achievementId: "player-award",
    statKey: "classes_with_win",
    scope: "player" as const,
    version: 1,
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

    const page = mount(AchievementsPage, { global: { stubs: ["NuxtLink"] } });
    try {
      await flushPromises();
      expect(api.getHeroExplorer).not.toHaveBeenCalled();
      expect(api.getHeroStatistics).not.toHaveBeenCalled();
      expect(api.getHeroAchievements).not.toHaveBeenCalled();
      expect(page.get('[data-scope="hero"]').attributes("disabled")).toBeDefined();
      expect(page.get('[data-scope="player"]').attributes("aria-pressed")).toBe("true");
      expect(page.get("li h2").text()).toBe("Master of three classes");
      expect(page.get("li").text()).toContain("Locked");
      expect(page.get("li progress").attributes("value")).toBe("0");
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
  const page = mount(AchievementsPage, { global: { stubs: ["NuxtLink"] } });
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
    expect(page.get("li h2").text()).toBe("Master of three classes");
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
  const page = mount(AchievementsPage, { global: { stubs: ["NuxtLink"] } });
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
    expect(page.get("li h2").text()).toBe("Final account");
    expect(page.get<HTMLInputElement>("#achievement-search").element.value).toBe("");
    expect(page.text()).not.toContain("Master of three classes");
  } finally {
    page.unmount();
  }
});
