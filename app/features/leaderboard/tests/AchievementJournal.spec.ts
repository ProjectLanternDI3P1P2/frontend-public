import { flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { GatewayError } from "~/shared/utils/gateway";
import AchievementJournal from "../components/AchievementJournal.vue";
import { HeroClass, type HeroAchievement } from "../types";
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
  labelEn: "Dungeon explorer",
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
  vi.spyOn(navigator, "languages", "get").mockReturnValue(["fr-FR"]);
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
  const view = mount(AchievementJournal, { props: { heroId: "selected" } });
  expect(view.text()).toContain("Loading achievements");
  await flushPromises();
  expect(view.get('[data-scope="hero"] .achievements__date time').attributes("datetime")).toBe(
    asOf,
  );
  expect(view.get(".achievements__earned").text()).toContain(
    "Retired",
  );
  const grantTime = view.get(".achievements__grant time");
  expect(grantTime.attributes("datetime")).toBe("2026-01-03T11:00:00Z");
  expect(grantTime.text()).toBe(new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium", timeStyle: "short",
  }).format(new Date("2026-01-03T11:00:00Z")));
  expect(view.get("li progress").attributes("aria-label")).toBe(goal.labelEn);
  expect(view.text()).toContain("Dungeons won. Reach 10.");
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
  const view = mount(AchievementJournal, { props: { heroId: "selected" } });
  await flushPromises();
  const [uncovered, covered] = view.findAll("li");
  expect(uncovered?.text()).toContain("Locked");
  expect(uncovered?.get("progress").attributes()).toMatchObject({ value: "0", "aria-hidden": "true" });
  expect(uncovered?.text()).not.toContain("Partial data coverage");
  expect(uncovered?.text()).not.toContain("Progress 0");
  expect(uncovered?.text()).not.toContain("%");
  expect(covered?.text()).toContain("Progress 0 / 10");
  expect(covered?.get("progress").attributes()).toMatchObject({ value: "0", max: "10" });
  expect(covered?.text()).toContain("0%");
  expect(view.find(".achievements__earned").exists()).toBe(false);
  view.unmount();
});

it("recovers independently and hides technical failure details", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockRejectedValueOnce(new Error("internal-secret"));
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(AchievementJournal, { props: { heroId: "selected" } });
  await flushPromises();
  expect(view.text()).not.toContain("internal-secret");
  await view.get(".leaderboard-load-state button").trigger("click");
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
      { ...goal, achievementId: "future", labelEn: undefined, statKey: "underlying_private_field" },
    ],
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(AchievementJournal, { props: { heroId: "selected" } });
  await flushPromises();
  expect(view.text()).toContain(
    "Global top-three finishes at season end. Reach 1.",
  );
  expect(view.text()).toContain("Wins with the same teammate. Reach 5.");
  expect(view.text()).not.toContain("underlying_private_field");
  expect(view.text()).toContain("Condition unavailable");
  expect(view.findAll("li h2").at(-1)?.text()).toBe("Achievement");
  view.unmount();
});

it("summarises active grants, keeps retired history separate and localises the published titles", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockResolvedValue({
    asOf,
    items: [
      { ...goal, achievementId: "dungeons_completed", version: 1, labelEn: undefined, grantedAt: "2026-01-03T11:00:00Z" },
      { ...goal, achievementId: "retired", retired: true, unlockRate: 0.001, grantedAt: "2026-01-02T11:00:00Z" },
      { ...goal, achievementId: "later", labelEn: "Later grant", grantedAt: "2026-01-04T11:00:00Z", unlockRate: null },
      { ...goal, achievementId: "threshold", value: 10 },
      { ...goal, achievementId: "unknown", complete: false, value: null },
    ],
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(AchievementJournal, { props: { heroId: "selected" } });
  await flushPromises();
  const summary = view.get(".achievements__summary").text();
  const details = view.get<HTMLDetailsElement>(".achievements__details");
  expect(details.get("summary").text()).toBe("Unlock details");
  expect(details.element.open).toBe(false);
  const progress = view.get('[data-scope="hero"]');
  expect(progress.text()).toContain("2 / 4 unlocked");
  expect(progress.text()).toContain("50%");
  expect(progress.get("progress").attributes("value")).toBe("2");
  const cards = view.findAll(".achievements__summary > div");
  expect(cards[0]?.text()).toContain("Later grant");
  expect(cards[1]?.text()).toContain("Victorious return");
  expect(cards[1]?.text()).toContain("12.5% of heroes");
  expect(cards[2]?.get("dd").text()).toBe("1");
  expect(summary).toContain("Retired achievements unlocked");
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
  const view = mount(AchievementJournal, { props: { heroId: "selected" } });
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
    expect(view.text()).toContain(goal.labelEn);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(view.text()).not.toContain(goal.labelEn);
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
  const view = mount(AchievementJournal, { props: { heroId: "first" } });
  await view.setProps({ heroId: "other" });
  pending.resolve({ asOf, items: [goal] });
  await flushPromises();
  expect(view.text()).not.toContain(goal.labelEn);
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
      labelEn: undefined,
      achievementId: key,
      statKey: key,
      grantedAt: key === "critical_hits" ? asOf : null,
    })),
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(AchievementJournal, { props: { heroId: "selected" } });
  try {
    await flushPromises();
    expect(view.findAll("li")).toHaveLength(36);
    expect(view.text()).not.toContain("Condition unavailable");
    expect(view.get('[data-scope="hero"]').text()).toContain("1 / 36 unlocked");
    await view.get("#achievement-search").setValue("20% HP");
    expect(view.get("li h2").text()).toBe("First aid");
    expect(view.get("li").text()).toContain("Progress 3 / 10");
    await view.get("#achievement-state").setValue("earned");
    expect(view.text()).toContain("No achievements match");
    await view.get("#achievement-search").setValue("Eagle eye");
    expect(view.findAll("li")).toHaveLength(1);
    expect(view.get("li").text()).toContain("Critical hits that dealt damage");
    expect(view.get("li").text()).toContain("Unlocked");
    expect(view.get('[data-scope="hero"]').text()).toContain("1 / 36 unlocked");
    expect(api.getHeroAchievements).toHaveBeenCalledOnce();
  } finally {
    view.unmount();
  }
});

const accountGoal: HeroAchievement = {
  ...goal,
  achievementId: "all_classes_victory",
  statKey: "classes_with_win",
  scope: "player",
  labelEn: "Master of three classes",
  conditionEn: "Win a dungeon with each of the three classes.",
  target: 3,
  value: 2,
  classProgress: [HeroClass.MAGE, HeroClass.WARRIOR],
  unlockRate: 0.000001,
};

it("keeps hero and account counts, class rules, filters and rarity separate", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockResolvedValue({
    asOf,
    items: Array.from({ length: 44 }, (_, i) => ({
      ...goal,
      scope: "hero",
      achievementId: "hero-" + i,
      labelEn: "Trial " + i,
      conditionEn: i < 36 ? "Win 10 dungeons." : "Cast 10 spells.",
      heroClass: i < 36 ? null : HeroClass.MAGE,
      grantedAt: i === 36 ? asOf : null,
    })),
  });
  api.getPlayerAchievements.mockResolvedValue({
    asOf: null,
    items: [
      accountGoal,
      ...Array.from({ length: 39 }, (_, i): HeroAchievement => ({
        ...goal,
        scope: "player",
        achievementId: "player-" + i,
        labelEn: "Account goal " + i,
        conditionEn: "Finish 10 sessions.",
        grantedAt: i < 4 ? asOf : null,
        unlockRate: i === 2 ? 0.011 : 0.65,
      })),
    ],
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(AchievementJournal, { props: { heroId: "first" } });
  try {
    await flushPromises();
    const hero = view.get('[data-scope="hero"]');
    const player = view.get('[data-scope="player"]');
    expect(hero.text()).toContain("1 / 44 unlocked");
    expect(player.text()).toContain("4 / 40 unlocked");
    expect(hero.text()).toContain("2%");
    expect(view.get(".achievements__summary").text()).toContain("12.5% of heroes");
    expect(view.findAll("li")).toHaveLength(44);
    await view.get("#achievement-class").setValue(true);
    expect(view.findAll("li")).toHaveLength(8);
    await view.get("#achievement-search").setValue("mage");
    await view.get("#achievement-state").setValue("earned");
    expect(view.findAll("li")).toHaveLength(1);
    expect(view.get("li").text()).toContain("Mage only");
    expect(view.get("li").text()).toContain("Cast 10 spells.");
    expect(view.get("li").text()).not.toContain("Reach");
    expect(view.get("li").text()).toContain("12.5% of heroes");

    await player.trigger("click");
    expect(view.findAll("li")).toHaveLength(40);
    expect(view.find("#achievement-class").exists()).toBe(false);
    expect(player.text()).toContain("10%");
    expect(view.get(".achievements__summary").text()).toContain("1.1% of accounts");
    expect(view.find(".achievements__date").exists()).toBe(false);
    await view.get("#achievement-order").setValue("rarest");
    await view.get("#achievement-state").setValue("active");
    await view.get("#achievement-search").setValue("three classes");
    expect(view.findAll("li")).toHaveLength(1);
    const card = view.get("li");
    expect(card.text()).toContain("Progress 2 / 3");
    expect(card.text()).toContain("<0.01% of accounts");
    expect(card.findAll("dl div").map((row) => row.text())).toEqual([
      "WarriorEarned", "MageEarned", "ShamanRemaining",
    ]);

    await hero.trigger("click");
    expect(view.findAll("li")).toHaveLength(1);
    expect(view.get("li h2").text()).toBe("Trial 36");
    expect(view.get<HTMLInputElement>("#achievement-class").element.checked).toBe(true);
    expect(view.get<HTMLSelectElement>("#achievement-order").element.value).toBe("");
    await player.trigger("click");
    await view.setProps({ heroId: "second" });
    await flushPromises();
    expect(view.get("li h2").text()).toBe("Master of three classes");
    expect(view.get<HTMLSelectElement>("#achievement-order").element.value).toBe("rarest");
    expect(api.getPlayerAchievements).toHaveBeenCalledOnce();
    expect(api.getHeroAchievements).toHaveBeenCalledTimes(2);
    await hero.trigger("click");
    expect(view.findAll("li")).toHaveLength(44);
    expect(view.get<HTMLInputElement>("#achievement-search").element.value).toBe("");
    expect(view.get<HTMLInputElement>("#achievement-class").element.checked).toBe(false);
    const clear = view.get<HTMLButtonElement>(".ui-filter-bar__clear");
    expect(clear.element.disabled).toBe(true);
    await view.get("#achievement-search").setValue("cast");
    await view.get("#achievement-state").setValue("earned");
    await view.get("#achievement-order").setValue("rarest");
    await view.get("#achievement-class").setValue(true);
    expect(clear.element.disabled).toBe(false);
    await clear.trigger("click");
    expect(view.findAll("li")).toHaveLength(44);
    expect(clear.element.disabled).toBe(true);
    expect(view.get<HTMLInputElement>("#achievement-class").element.checked).toBe(false);
  } finally {
    view.unmount();
  }
});

it("uses published English conditions, shows empty class progress and only grants on a date", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockResolvedValue({
    asOf,
    items: [{
      ...goal, achievementId: "dungeons_completed", version: 1,
      labelEn: "A new victory", conditionEn: "Complete 10 dungeons with your party.",
    }],
  });
  api.getPlayerAchievements.mockResolvedValue({
    asOf,
    items: [
      { ...accountGoal, value: 0, classProgress: [] },
      {
        ...goal, scope: "player", achievementId: "another", classProgress: null,
        value: goal.target, unlockRate: 0.999999,
      },
    ],
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(AchievementJournal, { props: { heroId: "first" } });
  try {
    await flushPromises();
    expect(view.get("li h2").text()).toBe("A new victory");
    expect(view.get("li p").text()).toBe("Complete 10 dungeons with your party.");
    await view.get('[data-scope="player"]').trigger("click");
    expect(view.findAll("dl")).toHaveLength(1);
    expect(view.findAll("dd").map((dd) => dd.text())).toEqual(Array(3).fill("Remaining"));
    expect(view.get('[data-scope="player"]').text()).toContain("0 / 2 unlocked");
    expect(view.text()).toContain("Progress 0 / 3");
    expect(view.text()).toContain("Progress 10 / 10");
    expect(view.text()).toContain(">99.99% of accounts");
    expect(view.text()).not.toContain("Dungeons won");
    expect(view.find(".achievements__earned").exists()).toBe(false);
  } finally {
    view.unmount();
  }
});

it("orders by the rarest published rate with retired and missing rates last", async () => {
  const api = apiStub();
  api.getPlayerAchievements.mockResolvedValue({
    asOf,
    items: [
      { ...goal, achievementId: "a", labelEn: "Unknown", unlockRate: null },
      { ...goal, achievementId: "b", labelEn: "Retired", unlockRate: 0.01, retired: true },
      { ...goal, achievementId: "c", labelEn: "Common", unlockRate: 0.75 },
      { ...goal, achievementId: "d", labelEn: "Rare", unlockRate: 0.05 },
      { ...goal, achievementId: "e", labelEn: "Zero", unlockRate: 0 },
    ],
  });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(AchievementJournal, { props: { heroId: "" } });
  try {
    await flushPromises();
    await view.get("#achievement-order").setValue("rarest");
    expect(view.findAll("li h2").map((h) => h.text())).toEqual([
      "Zero", "Rare", "Common", "Unknown", "Retired",
    ]);
    expect(view.findAll(".achievements__rate")).toHaveLength(3);
    await view.get("#achievement-order").setValue("");
    expect(view.get("li h2").text()).toBe("Unknown");
  } finally {
    view.unmount();
  }
});

it("retries a failed account read without losing a successful hero publication", async () => {
  const api = apiStub();
  api.getHeroAchievements.mockResolvedValue({ items: [goal], asOf });
  api.getPlayerAchievements
    .mockRejectedValueOnce(new Error("private backend details"))
    .mockResolvedValueOnce({ items: [accountGoal], asOf });
  useLeaderboardApi.mockReturnValue(api);
  const view = mount(AchievementJournal, { props: { heroId: "selected" } });
  try {
    await flushPromises();
    expect(view.get("li h2").text()).toBe("Dungeon explorer");
    const account = view.get('[data-scope="player"]');
    expect(account.text()).toContain("Unavailable");
    await account.trigger("click");
    expect(view.text()).not.toContain("private backend details");
    expect(view.find("li").exists()).toBe(false);
    await view.get(".leaderboard-load-state button").trigger("click");
    await flushPromises();
    expect(view.get("li h2").text()).toBe("Master of three classes");
    expect(api.getPlayerAchievements).toHaveBeenCalledTimes(2);
    expect(api.getHeroAchievements).toHaveBeenCalledOnce();
  } finally {
    view.unmount();
  }
});
