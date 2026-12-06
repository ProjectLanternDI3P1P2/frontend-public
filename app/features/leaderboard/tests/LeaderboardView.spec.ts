import { flushPromises, mount } from "@vue/test-utils";
import { ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import LeaderboardView from "../components/LeaderboardView.vue";
import { DEFAULT_RANKING_STATE } from "../leaderboardRules";
import {
  HeroClass,
  LoadStatus,
  RankingPeriod,
  RankingSort,
  type RankingQuery,
  type RankingResponse,
} from "../types";
import { apiStub, entry, ranking } from "./fixtures/leaderboardFixtures";
import { heroDetail } from "./fixtures/rankingDetailFixtures";

const { usePublicRanking, useLeaderboardApi } = vi.hoisted(() => ({
  usePublicRanking: vi.fn(),
  useLeaderboardApi: vi.fn(),
}));

vi.mock("../composables/usePublicRanking", () => ({ usePublicRanking }));
vi.mock("../api/leaderboardApi", () => ({ useLeaderboardApi }));

const refreshPublicRanking = vi.fn();

function mountBoard(
  query: RankingQuery = { ...DEFAULT_RANKING_STATE },
  anonymous: RankingResponse & { period?: RankingPeriod } = ranking({
    entries: [entry(1)],
    totalCount: 1,
  }),
) {
  usePublicRanking.mockReturnValue({
    status: ref(LoadStatus.READY),
    ranking: ref(anonymous),
    errorMessage: "",
    retry: refreshPublicRanking,
  });
  const board = mount(LeaderboardView, {
    props: {
      playerId: null,
      query,
      "onUpdate:query": (query: RankingQuery) => void board.setProps({ query }),
    },
  });
  return board;
}

afterEach(() => vi.resetAllMocks());

describe("the unified leaderboard", () => {
  it("explains the displayed comparison and distinguishes new heroes from missing history", async () => {
    useLeaderboardApi.mockReturnValue(apiStub());
    const board = mountBoard(
      { ...DEFAULT_RANKING_STATE, period: RankingPeriod.WEEK },
      {
        ...ranking({
          entries: [
            entry(1, "first", { rankDelta: 3 }),
            entry(2, "second", { rankDelta: null, isNew: true }),
            entry(3, "third", { rankDelta: null }),
          ],
          totalCount: 3,
        }),
        period: RankingPeriod.WEEK,
      },
    );
    const trends = board.findAll(".ranking-trend");
    expect(trends.map((trend) => trend.text())).toEqual(["▲ 3", "NEW", "—"]);
    expect(trends[0]?.attributes("title")).toContain("the end of last week");
    expect(trends[2]?.attributes("title")).toBe("No previous ranking available");

    await board.get("select#ranking-period").setValue(RankingPeriod.SEASON);
    expect(trends[0]?.attributes("title")).toContain("the end of last week");
    board.unmount();
  });

  it("explains the update delay when a visitor opens the information above the table", async () => {
    useLeaderboardApi.mockReturnValue(apiStub());
    const board = mountBoard();
    const info = board.get(
      'header button[aria-label="About leaderboard updates"]',
    );
    expect(info.attributes("aria-expanded")).toBe("false");
    await info.trigger("click");
    expect(info.attributes("aria-expanded")).toBe("true");
    expect(board.get(".leaderboard__info").text()).toContain(
      "may take a little time to update",
    );
    expect(board.get(".leaderboard__info").isVisible()).toBe(true);
    board.unmount();
  });

  it("applies filters, sort and refresh to the anonymous query", async () => {
    const api = apiStub();
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard({ ...DEFAULT_RANKING_STATE, page: 2 });
    const publicQuery = usePublicRanking.mock.calls[0]?.[0];
    expect(publicQuery.value.page).toBe(2);

    await board.get("select#ranking-class").setValue(HeroClass.MAGE);
    await board.get("select#ranking-period").setValue(RankingPeriod.WEEK);
    await board.get("select#ranking-sort").setValue(RankingSort.LEVEL);
    await flushPromises();
    expect(publicQuery.value).toMatchObject({
      heroClass: HeroClass.MAGE,
      period: RankingPeriod.WEEK,
      sort: RankingSort.LEVEL,
      page: 1,
    });

    const refresh = board.get(".leaderboard__actions button");
    expect(refresh.text()).toBe("Refresh");
    await refresh.trigger("click");
    expect(refreshPublicRanking).toHaveBeenCalledOnce();
    expect(api.getRanking).not.toHaveBeenCalled();
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();
    board.unmount();
  });

  it("keeps the public table and requests personal data only while signed in", async () => {
    const api = apiStub();
    const ownHero = entry(80, "me", { heroName: "My ranked hero" });
    api.getRanking.mockResolvedValue(ranking({ me: [ownHero] }));
    api.getRankingHeroDetail.mockResolvedValue(heroDetail());
    api.listPlayerHeroes.mockResolvedValue([
      { id: "first", name: "First hero", isSelected: false },
      { id: "selected", name: "Selected hero", isSelected: true },
    ]);
    useLeaderboardApi.mockReturnValue(api);

    const board = mountBoard();
    expect(board.findAll("table")).toHaveLength(1);
    expect(board.text()).toContain("Hero 1");
    expect(board.find("summary").exists()).toBe(false);
    expect(api.getRanking).not.toHaveBeenCalled();

    await board.setProps({ playerId: "player-1" });
    await flushPromises();
    expect(board.findAll("table")).toHaveLength(1);
    expect(board.text()).toContain("My ranked hero");
    expect(board.text()).toContain("Jump to my rank");
    expect(api.getRanking).toHaveBeenCalledTimes(1);
    expect(api.getRankingHeroDetail).not.toHaveBeenCalled();
    expect(api.getRankingHeroFacts).not.toHaveBeenCalled();
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();

    await board.get("button[data-hero-id='hero-1']").trigger("click");
    await flushPromises();
    expect(api.getRankingHeroDetail).toHaveBeenCalledWith(
      "hero-1",
      expect.anything(),
    );
    expect(board.text()).toContain("Win rate");
    expect(api.getRankingHeroFacts).not.toHaveBeenCalled();

    const statistics = board.get("details");
    statistics.element.open = true;
    await statistics.trigger("toggle");
    await flushPromises();
    expect(api.listPlayerHeroes).toHaveBeenCalledTimes(1);
    expect(api.getHeroStatistics).toHaveBeenCalledWith(
      "me",
      "selected",
      expect.anything(),
    );
    await board.get("select#statistics-hero").setValue("first");
    await flushPromises();
    expect(api.getHeroStatistics).toHaveBeenLastCalledWith(
      "me",
      "first",
      expect.anything(),
    );

    await board.setProps({ playerId: null });
    await flushPromises();
    expect(board.find("summary").exists()).toBe(false);
    expect(board.text()).not.toContain("My ranked hero");
    expect(board.text()).toContain("Hero 1");
    expect(api.getRanking).toHaveBeenCalledTimes(1);
    board.unmount();
  });

  it("keeps the current rows and page visible while fetching the next page or refreshing", async () => {
    const api = apiStub();
    const nextPage = Promise.withResolvers<RankingResponse>();
    const refresh = Promise.withResolvers<RankingResponse>();
    api.getRanking
      .mockResolvedValueOnce(ranking())
      .mockReturnValueOnce(nextPage.promise)
      .mockReturnValueOnce(refresh.promise);
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard();
    await board.setProps({ playerId: "player-1" });
    await flushPromises();

    await board
      .get(".ranking-pagination__buttons button:last-child")
      .trigger("click");
    await flushPromises();
    expect(api.getRanking).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 2, pageSize: 50 }),
      expect.anything(),
    );
    expect(board.get("tbody").text()).toContain("Hero 1");
    expect(board.get(".ranking-pagination").text()).toContain(
      "50 of 142 · page 1 of 3",
    );
    expect(board.text()).not.toContain("Loading leaderboard");

    nextPage.resolve(
      ranking({
        page: 2,
        entries: [entry(51, null, { heroName: "Next hero" })],
      }),
    );
    await flushPromises();
    expect(board.get("tbody").text()).toContain("Next hero");
    expect(board.get(".ranking-pagination").text()).toContain("page 2 of");

    await board.get(".leaderboard__actions button").trigger("click");
    expect(board.get("tbody").text()).toContain("Next hero");
    expect(board.get(".leaderboard-table").attributes("aria-busy")).toBe(
      "true",
    );
    expect(board.text()).not.toContain("Loading leaderboard");

    refresh.resolve(
      ranking({
        page: 2,
        entries: [entry(51, null, { heroName: "Updated hero" })],
      }),
    );
    await flushPromises();
    expect(board.get("tbody").text()).toContain("Updated hero");
    expect(board.get(".leaderboard-table").attributes("aria-busy")).toBe(
      "false",
    );
    board.unmount();
  });

  it("updates the metrics with the sorted results and keeps the table aligned", async () => {
    const api = apiStub();
    const winRateRanking = Promise.withResolvers<RankingResponse>();
    api.getRanking
      .mockResolvedValueOnce(ranking())
      .mockReturnValueOnce(winRateRanking.promise);
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard();
    await board.setProps({ playerId: "player-1" });
    await flushPromises();
    const headers = () =>
      board
        .findAll("thead th")
        .map((header) => header.text())
        .slice(4);
    expect(headers()).toEqual(["Level", "Total XP"]);

    await board.get("select#ranking-sort").setValue(RankingSort.WIN_RATE);
    expect(headers()).toEqual(["Level", "Total XP"]);
    winRateRanking.resolve(
      ranking({ entries: [entry(1, "other", { winRate: 0.5432 }), entry(2)] }),
    );
    await flushPromises();
    expect(headers()).toEqual(["Win rate", "Runs"]);
    expect(board.get("tbody tr:first-child").text()).toContain("54.3%");
    expect(board.get("tbody tr:last-child").text()).toContain("50.0%");

    api.getRanking.mockResolvedValue(ranking({ me: [entry(80, "me")] }));
    await board.get("select#ranking-sort").setValue(RankingSort.LAST_ACTIVITY);
    await flushPromises();
    expect(headers()).toEqual(["Last activity"]);
    expect(board.get("tbody time").attributes("datetime")).toBe(
      "2026-10-21T11:57:00Z",
    );
    expect(board.get("tfoot th").attributes("colspan")).toBe("5");
    board.unmount();
  });

  it("ignores an earlier session response that resolves after logout", async () => {
    const api = apiStub();
    let finish!: (response: RankingResponse) => void;
    api.getRanking.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard();

    await board.setProps({ playerId: "player-1" });
    await board.setProps({ playerId: null });
    expect(api.getRanking.mock.calls[0]?.[1]?.aborted).toBe(true);
    finish(ranking({ me: [entry(72, "me", { heroName: "Stale account" })] }));
    await flushPromises();
    expect(board.text()).not.toContain("Stale account");
    expect(board.text()).toContain("Hero 1");
    board.unmount();
  });
});
