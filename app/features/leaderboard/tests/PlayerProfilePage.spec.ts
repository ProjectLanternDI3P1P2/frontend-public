import { flushPromises, mount } from "@vue/test-utils";
import { ref } from "vue";
import { afterEach, expect, it, vi } from "vitest";
import { GatewayError } from "~/shared/utils/gateway";
import PlayerProfilePage from "~/pages/leaderboard/players/[playerId].vue";
import { RunOutcome, type PlayerProfile } from "../types";
import { apiStub } from "./fixtures/leaderboardFixtures";
import { heroDetail } from "./fixtures/rankingDetailFixtures";

const { useAuth, useLeaderboardApi } = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useLeaderboardApi: vi.fn(),
}));
vi.mock("~/features/auth/composables/useAuth", () => ({ useAuth }));
vi.mock("../api/leaderboardApi", () => ({ useLeaderboardApi }));

const profile: PlayerProfile = {
  displayName: "Ari",
  publicHandle: "ari-12345678",
  newGamePlusLevel: 1,
  completedSessionCount: 18,
  isDemo: false,
  heroes: [
    {
      heroId: "hero-1",
      name: "Brakka",
      className: "Warrior",
      level: 12,
      totalXp: 24000,
      rank: 7,
      runs: 23,
      victories: 12,
      bossesDefeated: 14,
    },
  ],
  runs: heroDetail().lastRuns,
  page: 1,
  pageSize: 20,
  totalCount: 23,
};
function mountPage(heroId = "") {
  const api = apiStub();
  api.getPlayerProfile.mockResolvedValue(profile);
  const user = ref<{ id: string } | null>(null);
  useAuth.mockReturnValue({ user, ready: ref(true) });
  useLeaderboardApi.mockReturnValue(api);
  vi.stubGlobal("useRoute", () => ({
    params: { playerId: "other" },
    query: { heroId },
  }));
  vi.stubGlobal("useSeoMeta", vi.fn());
  const page = mount(PlayerProfilePage, {
    global: { stubs: { NuxtLink: { template: "<a><slot /></a>" } } },
  });
  return { api, user, page };
}
afterEach(() => {
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});

it("loads another player's profile after sign-in, filters and resets pagination, then clears on sign-out", async () => {
  const { api, page, user } = mountPage();
  expect(page.text()).toContain("Sign in");
  expect(api.getPlayerProfile).not.toHaveBeenCalled();
  user.value = { id: "viewer" };
  await flushPromises();
  expect(page.get("h1").text()).toBe("Ari");
  expect(page.text()).toContain("24,000 XP");
  expect(page.text()).toContain("Floor 4");
  expect(page.text()).toContain("Abandoned");
  expect(page.text()).toContain("+340 XP");
  expect(api.getHeroStatistics).not.toHaveBeenCalled();
  api.getPlayerProfile.mockResolvedValueOnce({ ...profile, page: 2 });
  await page.get("nav button:last-child").trigger("click");
  await flushPromises();
  expect(api.getPlayerProfile).toHaveBeenLastCalledWith(
    "other",
    { heroId: "", outcome: "", page: 2 },
    expect.anything(),
  );
  await page.get("#history-hero").setValue("hero-1");
  await flushPromises();
  api.getPlayerProfile.mockResolvedValueOnce({
    ...profile,
    runs: [],
    totalCount: 0,
  });
  await page.get("#history-outcome").setValue(RunOutcome.VICTORY);
  await flushPromises();
  expect(api.getPlayerProfile).toHaveBeenLastCalledWith(
    "other",
    { heroId: "hero-1", outcome: "victory", page: 1 },
    expect.anything(),
  );
  expect(page.text()).toContain("No runs match");
  user.value = null;
  await flushPromises();
  expect(page.text()).not.toContain("Brakka");
  page.unmount();
});

it("opens the selected hero, handles an unavailable profile and cancels outstanding requests", async () => {
  const { api, page, user } = mountPage("hero-1");
  api.getPlayerProfile.mockRejectedValueOnce(
    new GatewayError(404, { message: "", code: "missing" }),
  );
  user.value = { id: "viewer" };
  await flushPromises();
  expect(page.text()).toContain("no longer available");
  expect(api.getPlayerProfile).toHaveBeenCalledWith(
    "other",
    { heroId: "hero-1", outcome: "", page: 1 },
    expect.anything(),
  );
  await page.get("button").trigger("click");
  await flushPromises();
  expect(page.text()).toContain("Brakka");
  const signal = api.getPlayerProfile.mock.calls[1]?.[2];
  page.unmount();
  expect(signal?.aborted).toBe(true);
});
