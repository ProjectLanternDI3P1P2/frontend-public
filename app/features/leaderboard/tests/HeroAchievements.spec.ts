import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import HeroAchievements from "../components/HeroAchievements.vue";
import type { HeroAchievement } from "../types";
import { apiStub } from "./fixtures/leaderboardFixtures";

const { useLeaderboardApi } = vi.hoisted(() => ({
  useLeaderboardApi: vi.fn(),
}));
vi.mock("../api/leaderboardApi", () => ({ useLeaderboardApi }));
afterEach(() => vi.resetAllMocks());

const goal: HeroAchievement = {
  achievementId: "private-id",
  version: 2,
  label: "Dungeon explorer",
  statKey: "dungeons_completed",
  target: 10,
  value: 3,
  complete: true,
  retired: false,
  grantedAt: null,
  unlockRate: 0.125,
};
const asOf = "2026-03-26T14:00:00Z";

it("keeps historical grants alongside a replacement definition without inferring completion", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockResolvedValue({
    asOf,
    items: [
      {
        ...goal,
        version: 1,
        target: 1,
        retired: true,
        value: null,
        grantedAt: "2026-01-03T11:00:00Z",
      },
      goal,
    ],
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroAchievements, { props: { heroId: "selected" } });
  expect(view.text()).toContain("Loading achievements");
  await flushPromises();
  expect(view.get(".achievements__date time").attributes("datetime")).toBe(
    asOf,
  );
  expect(view.get(".achievements__earned").text()).toContain(
    "Reach 1 · Retired",
  );
  expect(view.get(".achievements__grant time").attributes("datetime")).toBe(
    "2026-01-03T11:00:00Z",
  );
  expect(view.get("progress").attributes("aria-label")).toBe(goal.label);
  expect(view.text()).toContain("Dungeons won · Reach 10");
  expect(view.text()).toContain("Progress 3 / 10");
  expect(view.text()).toContain("12.5%");
  expect(view.html()).not.toContain("private-id");
  view.unmount();
});

it("distinguishes missing data and explicit zero for a hero without grants", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockResolvedValue({
    asOf: null,
    items: [
      { ...goal, value: null, complete: false, unlockRate: null },
      { ...goal, achievementId: "second", value: 0, unlockRate: 0 },
    ],
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroAchievements, { props: { heroId: "selected" } });
  await flushPromises();
  const [uncovered, covered] = view.findAll("li");
  expect(uncovered?.text()).toContain("Partial data coverage");
  expect(uncovered?.text()).toContain("Progress unavailable");
  expect(uncovered?.text()).not.toContain("%");
  expect(covered?.text()).toContain("Progress 0 / 10");
  expect(covered?.text()).toContain("0%");
  expect(view.find(".achievements__earned").exists()).toBe(false);
  view.unmount();
});

it("recovers independently and hides technical failure details", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockRejectedValueOnce(new Error("internal-secret"));
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroAchievements, { props: { heroId: "selected" } });
  await flushPromises();
  expect(view.text()).not.toContain("internal-secret");
  await view.get("button").trigger("click");
  await flushPromises();
  expect(view.text()).toContain("No achievements");
  expect(api.getHeroAchievements).toHaveBeenCalledTimes(2);
  expect(api.getHeroStatistics).not.toHaveBeenCalled();
  view.unmount();
});

it("explains specialised conditions while keeping unpublished statistic keys private", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockResolvedValue({
    asOf,
    items: [
      { ...goal, statKey: "podium_finishes", target: 1 },
      {
        ...goal,
        achievementId: "second",
        statKey: "wins_with_same_teammate",
        target: 5,
      },
      { ...goal, achievementId: "future", statKey: "underlying_private_field" },
    ],
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroAchievements, { props: { heroId: "selected" } });
  await flushPromises();
  expect(view.text()).toContain(
    "Global top-three finishes at season end · Reach 1",
  );
  expect(view.text()).toContain("Wins with the same teammate · Reach 5");
  expect(view.text()).not.toContain("underlying_private_field");
  view.unmount();
});
