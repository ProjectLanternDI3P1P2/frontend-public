import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { GatewayError } from "~/shared/utils/gateway";
import HeroAchievements from "../components/HeroAchievements.vue";
import type { HeroAchievement } from "../types";
import { apiStub } from "./fixtures/leaderboardFixtures";

const { useLeaderboardApi } = vi.hoisted(() => ({
  useLeaderboardApi: vi.fn(),
}));
vi.mock("../api/leaderboardApi", () => ({ useLeaderboardApi }));
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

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
  expect(view.text()).toContain("Condition unavailable");
  view.unmount();
});

it("summarises active grants, keeps retired history separate and localises the published titles", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockResolvedValue({
    asOf,
    items: [
      { ...goal, achievementId: "dungeons_completed", version: 1, label: "Retour victorieux", grantedAt: "2026-01-03T11:00:00Z" },
      { ...goal, achievementId: "retired", retired: true, unlockRate: 0.001, grantedAt: "2026-01-02T11:00:00Z" },
      { ...goal, achievementId: "later", label: "Later grant", grantedAt: "2026-01-04T11:00:00Z", unlockRate: null },
      { ...goal, achievementId: "threshold", value: 10 },
      { ...goal, achievementId: "unknown", complete: false, value: null },
    ],
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroAchievements, { props: { heroId: "selected" } });
  await flushPromises();
  const summary = view.get(".achievements__summary").text();
  expect(summary).toContain("2 of 4 active achievements unlocked");
  expect(summary).toContain("50% complete");
  expect(summary).toContain("2 remaining");
  expect(summary).toContain("Retired achievements unlocked · 1");
  expect(summary).toContain("Latest unlock · Later grant");
  expect(summary).toContain("Victorious return (12.5%)");
  expect(view.text()).not.toContain("Retour victorieux");
  view.unmount();
});

it("refreshes visible grants, skips concurrent requests and clears stale private data on revocation", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const api = apiStub();
  const response = { items: [goal], asOf };
  const pending = Promise.withResolvers<typeof response>();
  api.getHeroAchievements
    .mockResolvedValueOnce(response)
    .mockReturnValueOnce(pending.promise)
    .mockRejectedValueOnce(new GatewayError(503, { code: "DOWN", message: "Offline" }))
    .mockRejectedValueOnce(new GatewayError(403, { code: "DENIED", message: "Forbidden" }));
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroAchievements, { props: { heroId: "selected" } });
  try {
    await flushPromises();
    hidden.mockReturnValue(true);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(api.getHeroAchievements).toHaveBeenCalledOnce();
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(30_000);
    expect(api.getHeroAchievements).toHaveBeenCalledTimes(2);
    pending.resolve({ ...response, items: [{ ...goal, grantedAt: asOf }] });
    await flushPromises();
    expect(view.get(".achievements__grant").text()).toContain("Unlocked");
    await vi.advanceTimersByTimeAsync(30_000);
    expect(view.text()).toContain("Refresh failed");
    expect(view.text()).toContain(goal.label);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(view.text()).not.toContain(goal.label);
    expect(view.text()).toContain("Achievements could not be loaded");
  } finally {
    view.unmount();
  }
  await vi.advanceTimersByTimeAsync(60_000);
  expect(api.getHeroAchievements).toHaveBeenCalledTimes(4);
});

it("ignores an earlier hero's delayed response", async () => {
  const api = apiStub();
  const pending = Promise.withResolvers<{ asOf: string; items: HeroAchievement[] }>();
  api.getHeroAchievements
    .mockReturnValueOnce(pending.promise)
    .mockResolvedValueOnce({ asOf, items: [] });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroAchievements, { props: { heroId: "first" } });
  await view.setProps({ heroId: "other" });
  pending.resolve({ asOf, items: [goal] });
  await flushPromises();
  expect(view.text()).not.toContain(goal.label);
  expect(view.text()).toContain("No achievements");
  expect(api.getHeroAchievements.mock.calls[0]?.[1]?.aborted).toBe(true);
  view.unmount();
});

it("explains all 36 initial definitions and filters by title, condition and unlock state", async () => {
  const keys = [
    "dungeons_started", "dungeons_completed", "games_completed", "total-xp", "level",
    "max_levels_per_award", "best_run_xp", "best_win_streak", "recovery_wins",
    "solo_wins", "party_wins", "full_party_wins", "last_survivor_wins",
    "winning_teammates", "wins_with_same_teammate", "hosted_wins", "highest_difficulty_won",
    "above_level_wins", "bosses_killed", "secondary_bosses_killed", "monster_types_defeated",
    "one_hp_wins", "podium_finishes", "flawless_combat_wins", "no_damage_wins",
    "no_consumable_wins", "max_kills_one_action", "critical_hits", "best_dodge_streak",
    "emergency_heals", "ally_healing", "secret_rooms", "full_floors", "chests_opened",
    "legendary_items", "distinct_items",
  ];
  const api = apiStub();
  api.getHeroAchievements.mockResolvedValue({
    asOf,
    items: keys.map((key) => ({
      ...goal,
      version: 1,
      label: "Untranslated",
      achievementId: key,
      statKey: key,
      grantedAt: key === "critical_hits" ? asOf : null,
    })),
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(HeroAchievements, { props: { heroId: "selected" } });
  try {
    await flushPromises();
    expect(view.findAll("li")).toHaveLength(36);
    expect(view.text()).not.toContain("Condition unavailable");
    expect(view.text()).not.toContain("Untranslated");
    expect(view.get(".achievements__summary").text()).toContain("1 of 36");
    await view.get("#achievement-search").setValue("20% HP");
    expect(view.get("li h3").text()).toBe("First aid");
    expect(view.get("li").text()).toContain("Progress 3 / 10");
    await view.get("#achievement-state").setValue("earned");
    expect(view.text()).toContain("No achievements match");
    await view.get("#achievement-search").setValue("Eagle eye");
    expect(view.findAll("li")).toHaveLength(1);
    expect(view.get("li").text()).toContain("Critical hits that dealt damage");
    expect(view.get("li").text()).toContain("Unlocked");
    expect(view.get(".achievements__summary").text()).toContain("1 of 36");
    expect(api.getHeroAchievements).toHaveBeenCalledOnce();
  } finally {
    view.unmount();
  }
});
