import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { GatewayError } from "~/shared/utils/gateway";
import HeroStatisticsExplorer from "../components/HeroStatisticsExplorer.vue";
import type { ExplorerItem, HeroExplorerResponse } from "../types";
import { apiStub } from "./fixtures/leaderboardFixtures";

const { useLeaderboardApi } = vi.hoisted(() => ({ useLeaderboardApi: vi.fn() }));
vi.mock("../api/leaderboardApi", () => ({ useLeaderboardApi }));

enableAutoUnmount(afterEach);
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.resetAllMocks();
});

const asOf = "2026-03-26T14:00:00Z";
const item: ExplorerItem = {
  key: "score",
  label: "Published score",
  scope: "hero",
  unit: "number",
  category: 1,
  family: "Ranking",
  status: "available",
  values: [{ label: null, value: "11200" }],
};
function response(heroId = "selected", category = 1): HeroExplorerResponse {
  const items = Array.from({ length: 312 }, (_, i): ExplorerItem => {
    const group = i === 311 ? 17 : 1 + (i % 17);
    const requested = group === category;
    return {
      ...item,
      key: i === 311 ? "rarest_achievement" : `stat-${i + 1}`,
      label: i === 311 ? "Rare rewards unlocked" : `Statistic ${i + 1}`,
      scope: i === 311 ? "account" : group === 15 ? "wallet" : "hero",
      category: group,
      family: `Family ${group}`,
      status: requested ? "available" : "notRequested",
      values: requested ? [{ label: null, value: String(1000 + i) }] : [],
    };
  });
  return { heroId, category, items, asOf };
}

function render(api: ReturnType<typeof apiStub>) {
  useLeaderboardApi.mockReturnValue(api);
  return mount(HeroStatisticsExplorer, { props: { heroId: "selected" }, attachTo: document.body });
}

it("browses every family and reaches all 312 values with one authenticated read per selection", async () => {
  const api = apiStub();
  api.getHeroExplorer.mockImplementation(async (hero, category) => response(hero, category));
  const view = render(api);
  expect(view.text()).toContain("Loading statistics");
  await flushPromises();
  expect(useLeaderboardApi).toHaveBeenCalledWith({ authenticated: true });
  expect(view.text()).toContain("312 statistics");
  expect(view.text()).toContain("17 categories");
  expect(view.get("time").attributes("datetime")).toBe(asOf);
  expect(view.findAll("nav button")).toHaveLength(17);
  expect(view.findAll("#metric-category option")).toHaveLength(17);
  const seen = new Set<string>();
  for (let category = 1; category <= 17; category++) {
    if (category > 1) {
      await view.get("#metric-category").setValue(String(category));
      await flushPromises();
    }
    expect(view.get("h3").text()).toBe(`Family ${category}`);
    expect(view.get("nav [aria-current]").text()).toContain(`Family ${category}`);
    view.findAll(".measurement").forEach((row) => seen.add(row.attributes("id")!));
  }
  expect(seen.size).toBe(312);
  expect(view.get("#measurement-rarest_achievement").text()).toContain("1,311");
  expect(api.getHeroExplorer).toHaveBeenCalledTimes(17);
});

it("searches all labels and scopes locally, focuses the requested value and returns to matches", async () => {
  const api = apiStub();
  api.getHeroExplorer.mockImplementation(async (hero, category) => response(hero, category));
  const view = render(api);
  await flushPromises();
  await view.get("#metric-scope").setValue("wallet");
  expect(view.get("output").text()).toContain("18 matches");
  await view.get("#metric-search").setValue("rewards RARE");
  expect(view.text()).toContain("Try another term");
  await view.get("#metric-scope").setValue("account");
  expect(view.get("output").text()).toContain("1 match");
  expect(view.get(".explorer__results button").text()).toContain("Rare rewards unlocked");
  expect(api.getHeroExplorer).toHaveBeenCalledOnce();
  await view.get(".explorer__results button").trigger("click");
  await flushPromises();
  expect(api.getHeroExplorer).toHaveBeenLastCalledWith("selected", 17, expect.anything());
  expect(document.activeElement?.id).toBe("measurement-rarest_achievement");
  expect(view.get("#measurement-rarest_achievement").text()).toContain("Account");
  await view.get(".explorer__category button").trigger("click");
  expect(view.get("output").text()).toContain("1 match");
  expect(document.activeElement?.id).toBe("metric-search");
  await view.get(".ui-filter-bar__clear").trigger("click");
  expect(view.get("h3").text()).toBe("Family 17");
});

it("distinguishes partial totals, missing data, no qualifying activity and zero", async () => {
  const api = apiStub();
  const localRunTime = new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date("2026-12-17T08:43:22Z"));
  const items: ExplorerItem[] = [
    { ...item, values: [{ label: null, value: "0" }] },
    { ...item, key: "not_yet_tracked", label: "Not yet tracked", status: "unavailable", values: [] },
    { ...item, key: "partial_total", label: "Partial total", status: "partial" },
    { ...item, key: "no_evidence", label: "No evidence", status: "partial", values: [] },
    {
      ...item, key: "win-rate", label: "Win rate", unit: "ratio", values: [
        { label: "2026-12-17 08:43:22 UTC\u00a0·\u00a0#1·v2", value: "0.125" },
        { label: "Floor 2", value: "0" },
      ],
    },
    { ...item, key: "gold_by_source", scope: "wallet", unit: "gold", values: [
      { label: "Purchases", value: "9.99" },
    ] },
    { ...item, key: "run_xp", label: "XP by run", values: [
      { label: "2026-12-17 08:43:22 UTC · #1", value: "497" },
    ] },
    { ...item, key: "first_victory", label: "First victory", status: "unavailable", notOccurred: true, values: [] },
  ];
  api.getHeroExplorer.mockResolvedValue({ heroId: "selected", category: 1, items, asOf: null });
  const view = render(api);
  await flushPromises();
  expect(view.get("#measurement-score .measurement__single").text()).toBe("0");
  expect(view.get("#measurement-not_yet_tracked .measurement__single").text()).toBe("Missing data");
  expect(view.get("#measurement-partial_total").text()).toContain("Partial data");
  expect(view.get("#measurement-partial_total").text()).toContain("11,200");
  expect(view.get("#measurement-no_evidence").text()).toContain("Missing data");
  expect(view.get("#measurement-first_victory .measurement__single").text()).toBe("No qualifying activity");
  expect(view.get("summary").text()).toBe("Breakdown (2)");
  expect(view.findAll("#measurement-win-rate dt span").map((part) => part.text()))
    .toEqual([localRunTime, "#1", "v2", "Floor 2"]);
  expect(view.findAll("dd").map((row) => row.text())).toEqual(["12.5%", "0%"]);
  expect(view.get("#measurement-gold_by_source").text()).toContain("Purchases");
  expect(view.get("#measurement-gold_by_source").text()).toContain("10 gold");
  expect(view.findAll("#measurement-run_xp small span").map((part) => part.text()))
    .toEqual([localRunTime, "#1"]);
  expect(view.find("time").exists()).toBe(false);
});

it("cancels superseded categories and drops a previous hero's late response", async () => {
  const api = apiStub();
  const pending = Promise.withResolvers<HeroExplorerResponse>();
  const other = Promise.withResolvers<HeroExplorerResponse>();
  api.getHeroExplorer
    .mockResolvedValueOnce(response())
    .mockReturnValueOnce(pending.promise)
    .mockImplementation(() => other.promise);
  const view = render(api);
  await flushPromises();
  await view.findAll("nav button")[1]!.trigger("click");
  expect(view.find(".measurement").exists()).toBe(false);
  await view.get("#metric-category").setValue("3");
  expect(api.getHeroExplorer.mock.calls[1]?.[2]?.aborted).toBe(true);
  await view.setProps({ heroId: "new" });
  expect(api.getHeroExplorer.mock.calls[2]?.[2]?.aborted).toBe(true);
  pending.resolve(response("selected", 2));
  other.resolve({ heroId: "new", category: 1, asOf: null, items: [] });
  await flushPromises();
  expect(view.find(".measurement").exists()).toBe(false);
  expect(view.text()).toContain("No detailed statistics available");
  expect(view.text()).not.toContain("Family 2");
});

it("refuses a response for another hero or category and retries without exposing errors", async () => {
  const api = apiStub();
  api.getHeroExplorer
    .mockRejectedValueOnce(new Error("confidential error"))
    .mockResolvedValueOnce(response("other"))
    .mockResolvedValueOnce(response("selected", 2))
    .mockResolvedValueOnce(response());
  const view = render(api);
  await flushPromises();
  for (let i = 0; i < 3; i++) {
    expect(view.text()).toContain("These statistics could not be loaded");
    expect(view.text()).not.toContain("confidential");
    expect(view.find(".measurement").exists()).toBe(false);
    await view.get(".leaderboard-load-state button").trigger("click");
    await flushPromises();
  }
  expect(view.get("#measurement-stat-1").text()).toContain("1,000");
});

it("retains a failed refresh only for temporary errors and clears private data on denial", async () => {
  vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
  vi.spyOn(document, "hidden", "get").mockReturnValue(false);
  const api = apiStub();
  api.getHeroExplorer
    .mockResolvedValueOnce(response())
    .mockRejectedValueOnce(new GatewayError(503, { code: "OFFLINE", message: "private" }))
    .mockRejectedValueOnce(new GatewayError(403, { code: "DENIED", message: "private" }));
  const view = render(api);
  await flushPromises();
  await vi.advanceTimersByTimeAsync(30_000);
  expect(view.text()).toContain("Refresh failed");
  expect(view.find(".measurement").exists()).toBe(true);
  await vi.advanceTimersByTimeAsync(30_000);
  expect(view.text()).not.toContain("private");
  expect(view.find(".measurement").exists()).toBe(false);
  expect(view.find("nav").exists()).toBe(false);
  expect(view.text()).toContain("These statistics could not be loaded");
});
