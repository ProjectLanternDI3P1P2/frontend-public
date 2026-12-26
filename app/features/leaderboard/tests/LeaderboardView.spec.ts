import { flushPromises, mount } from "@vue/test-utils";
import { ref } from "vue";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GatewayError } from "~/shared/utils/gateway";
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
    errorMessage: ref(""),
    retry: refreshPublicRanking,
  });
  const board = mount(LeaderboardView, {
    global: {
      stubs: {
        NuxtLink: { props: ["to"], template: '<a :href="to"><slot /></a>' },
      },
    },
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
  it.each([
    [RankingPeriod.ALL_TIME, "the previous all-time publication"],
    [RankingPeriod.WEEK, "the previous publication for this week"],
    [RankingPeriod.SEASON, "the previous publication for this season"],
  ] as const)("explains the %s comparison and distinguishes new heroes from missing history", async (period, reference) => {
    useLeaderboardApi.mockReturnValue(apiStub());
    const board = mountBoard(
      { ...DEFAULT_RANKING_STATE, period },
      {
        ...ranking({
          entries: [
            entry(1, "first", { rankDelta: 3 }),
            entry(2, "second", { rankDelta: null, isNew: true }),
            entry(3, "third", { rankDelta: null }),
          ],
          totalCount: 3,
        }),
        period,
      },
    );
    const trends = board.findAll(".ranking-trend");
    expect(trends.map((trend) => trend.text())).toEqual(["▲ 3", "NEW", "—"]);
    expect(trends[0]?.attributes("title")).toContain(reference);
    expect(trends[2]?.attributes("title")).toBe(
      "No previous ranking available",
    );

    expect(board.get(".ranking-trend + .visually-hidden").text()).toContain(reference);
    board.unmount();
  });

  it("shows boundaries for an unpublished week without a coverage message", async () => {
    useLeaderboardApi.mockReturnValue(apiStub());
    const periodInfo = {
      kind: RankingPeriod.WEEK,
      startAt: "2026-03-23T00:00:00Z",
      endAt: "2026-03-30T00:00:00Z",
      complete: false,
    };
    const board = mountBoard({ ...DEFAULT_RANKING_STATE, period: RankingPeriod.WEEK },
      { ...ranking({ periodInfo, entries: [], totalCount: 0 }), period: RankingPeriod.WEEK });
    expect(board.text()).not.toContain("Partial period coverage");
    const dates = board.findAll(".leaderboard__window time");
    expect(dates.map((date) => date.attributes("datetime"))).toEqual([periodInfo.startAt, periodInfo.endAt]);
    expect(board.text()).toContain("No heroes are ranked for this period yet.");
    board.unmount();
  });

  it("hides lifetime rows while the next period is loading", async () => {
    useLeaderboardApi.mockReturnValue(apiStub());
    const board = mountBoard();
    expect(board.text()).toContain("Hero 1");
    await board.get("select#ranking-period").setValue(RankingPeriod.WEEK);
    await flushPromises();
    expect(board.text()).not.toContain("Hero 1");
    board.unmount();
  });

  it("stands the first three on the podium and goes on with the fourth in the table", async () => {
    useLeaderboardApi.mockReturnValue(apiStub());
    const board = mountBoard(undefined, ranking());

    expect(board.findAll(".podium__name").map((name) => name.text())).toEqual([
      "Hero 1",
      "Hero 2",
      "Hero 3",
    ]);
    expect(board.get("tbody tr").text()).toContain("Hero 4");
    expect(board.get("tbody").text()).not.toContain("Hero 3 ");
    const bodyPosition = (selector: string) =>
      board.get<HTMLElement>(`${selector} [data-slot="body"]`).element.style.backgroundPosition;
    expect(bodyPosition(".podium__place--1")).toBe(bodyPosition(".podium__place--2"));
    expect(bodyPosition(".podium__place--1")).not.toBe(bodyPosition(".podium__place--3"));
    expect(bodyPosition(".podium__place--1")).not.toBe(bodyPosition("tbody"));
    board.unmount();
  });

  it("updates equipped layers when returning to the podium and when it stays visible", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval"] });
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    const unequipped = { appearance: { skinTone: 3 }, equipment: [] };
    const first = entry(1, "me", { visual: unequipped });
    const published = ranking({ entries: [first, entry(2), entry(3)] });
    const equipped = {
      ...unequipped,
      equipment: [{ type: "SWORD", name: "Moonblade", rarity: "Rare" }],
    };
    const api = apiStub();
    api.getRanking.mockResolvedValue(published);
    api.getPublicRanking
      .mockResolvedValueOnce(ranking({ entries: [entry(2, null, { rank: 1 }), { ...first, rank: 2, visual: equipped }] }))
      .mockResolvedValueOnce(ranking({ entries: [first] }));
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard(undefined, published);
    const weapon = () => board.find(".podium__place--1 [data-slot='weapon']");

    try {
      await board.setProps({ playerId: "player-1" });
      await flushPromises();
      expect(weapon().exists()).toBe(false);

      window.dispatchEvent(new Event("focus"));
      document.dispatchEvent(new Event("visibilitychange"));
      await flushPromises();
      expect(api.getPublicRanking).toHaveBeenCalledOnce();
      expect(api.getPublicRanking).toHaveBeenCalledWith(
        expect.objectContaining({ page: 1, pageSize: 3 }),
        expect.any(AbortSignal),
      );
      expect(weapon().exists()).toBe(true);

      hidden.mockReturnValue(true);
      await vi.advanceTimersByTimeAsync(30_000);
      expect(api.getPublicRanking).toHaveBeenCalledOnce();

      hidden.mockReturnValue(false);
      await vi.advanceTimersByTimeAsync(30_000);
      expect(weapon().exists()).toBe(false);
      expect(api.getPublicRanking).toHaveBeenCalledTimes(2);
      expect(api.getRanking).toHaveBeenCalledOnce();
    } finally {
      board.unmount();
      hidden.mockRestore();
      vi.useRealTimers();
    }
  });

  it("links the players of the podium to their profile, as the table does", () => {
    useLeaderboardApi.mockReturnValue(apiStub());
    const board = mountBoard(
      undefined,
      ranking({
        entries: [
          entry(1, null, { profileRef: "ari-12345678", playerName: "Ari" }),
          entry(2, null, { playerName: "Bea" }),
          entry(3),
          entry(4, null, { profileRef: "dan-12345678", playerName: "Dan" }),
        ],
      }),
    );

    expect(
      board.get('.podium a[href="/profiles/ari-12345678"]').text(),
    ).toBe("Ari");
    expect(board.findAll(".podium a")).toHaveLength(1);
    expect(board.get(".podium").text()).toContain("Bea");
    expect(board.get('tbody a[href="/profiles/dan-12345678"]').text()).toBe(
      "Dan",
    );
    board.unmount();
  });

  it("opens the details of a hero of the podium, for a signed-in player", async () => {
    const api = apiStub();
    api.getRanking.mockResolvedValue(ranking({ me: [entry(2, "me")] }));
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard();
    expect(board.find(".podium button").exists()).toBe(false);
    await board.setProps({ playerId: "player-1" });
    await flushPromises();

    const second = board.get('.podium [data-hero-id="hero-2"]');
    await second.trigger("click");

    expect(second.attributes("aria-expanded")).toBe("true");
    expect(board.find(".podium__detail").exists()).toBe(true);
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

  it("links anonymous visitors by public handle without opening private hero details", () => {
    useLeaderboardApi.mockReturnValue(apiStub());
    const board = mountBoard(
      undefined,
      ranking({
        entries: [
          entry(1, null, { profileRef: "ari-12345678", playerName: "Ari" }),
        ],
      }),
    );
    expect(board.get('a[href="/profiles/ari-12345678"]').text()).toBe("Ari");
    expect(board.find(".ranking-row__detail-toggle").exists()).toBe(false);
    board.unmount();
  });

  it("displays the published score without the update summary or coverage notices", async () => {
    const api = apiStub();
    const boss = {
      key: "bosses_killed",
      label: "Bosses killed",
      sortable: false,
      counted: true,
      multiplier: 5,
      covered: false,
    };
    const catalogue = [...ranking().catalogue, boss, { ...boss, key: "other", label: "Other", counted: false }];
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard(undefined, ranking({
      catalogue,
      entries: [entry(1, null, { score: 12345 })],
    }));
    expect(board.find(".leaderboard__meta").exists()).toBe(false);
    expect(board.text()).not.toContain("Partial score");
    expect(board.get('[data-statistic="score"]').text()).toBe("12,345");
    api.getRanking.mockResolvedValue(ranking({
      catalogue: [{ ...boss, covered: true }],
    }));
    await board.setProps({ playerId: "player-1" });
    await flushPromises();
    expect(board.find(".leaderboard__meta").exists()).toBe(false);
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
    useLeaderboardApi.mockReturnValue(api);

    const board = mountBoard();
    expect(board.findAll("table")).toHaveLength(1);
    expect(board.text()).toContain("Hero 1");
    expect(board.find(".leaderboard__statistics-link").exists()).toBe(false);
    expect(board.find('nav[aria-label="My progress"]').exists()).toBe(false);
    expect(api.getRanking).not.toHaveBeenCalled();

    await board.setProps({ playerId: "player-1" });
    await flushPromises();
    expect(board.findAll("table")).toHaveLength(1);
    expect(board.text()).toContain("My ranked hero");
    expect(board.text()).toContain("Jump to my rank");
    expect(board.text()).not.toContain("My profile");
    expect(board.find('a[href^="/leaderboard/statistics"]').exists()).toBe(false);
    expect(board.find('nav[aria-label="My progress"]').exists()).toBe(false);
    expect(api.getPlayerAchievements).not.toHaveBeenCalled();
    expect(api.getRanking).toHaveBeenCalledTimes(1);
    expect(api.getRankingHeroDetail).not.toHaveBeenCalled();
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();

    await board.get("button[data-hero-id='hero-1']").trigger("click");
    await flushPromises();
    expect(api.getRankingHeroDetail).toHaveBeenCalledWith(
      "hero-1",
      expect.anything(),
    );
    expect(board.text()).toContain("Win rate");
    expect(board.text()).toContain("Last 4 runs");
    expect(board.text()).toContain("Floor 4");
    expect(board.text()).toContain("Player 1");
    expect(board.find('a[href^="/profiles/p-1"]').exists()).toBe(false);
    expect(board.text()).not.toContain("View full run history");
    expect(board.find('a[href="/leaderboard/players/me"]').exists()).toBe(false);

    expect(board.find("#statistics-hero").exists()).toBe(false);
    expect(api.listPlayerHeroes).not.toHaveBeenCalled();
    expect(api.getHeroStatistics).not.toHaveBeenCalled();

    await board.setProps({ playerId: null });
    await flushPromises();
    expect(board.find(".leaderboard__statistics-link").exists()).toBe(false);
    expect(board.find('a[href^="/leaderboard/players/"]').exists()).toBe(false);
    expect(board.text()).not.toContain("My ranked hero");
    expect(board.text()).toContain("Hero 1");
    expect(api.getRanking).toHaveBeenCalledTimes(1);
    board.unmount();
  });

  it.each([
    { isDemo: false, createdAt: null },
    { isDemo: true, createdAt: "2026-03-04T10:00:00Z" },
  ])("shows only a recorded creation date (demo $isDemo)", async (detail) => {
    const api = apiStub();
    api.getRankingHeroDetail.mockResolvedValue(heroDetail(detail));
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard();
    await board.setProps({ playerId: "player-1" });
    await flushPromises();
    await board.get("button[data-hero-id='hero-1']").trigger("click");
    await flushPromises();

    const facts = board.findAll(".ranking-row-detail__facts")[1]!;
    if (detail.createdAt) {
      expect(facts.get("time").attributes("datetime")).toBe(detail.createdAt);
      expect(board.get(".ranking-row-detail__runs").text()).toContain("Demo");
    } else {
      expect(facts.text()).not.toContain("Created");
      expect(facts.find("time").exists()).toBe(false);
    }
    board.unmount();
  });

  it("separates the weekly figures from the hero career and only links a public handle", async () => {
    const api = apiStub();
    const response = ranking({
      periodInfo: {
        kind: RankingPeriod.WEEK,
        startAt: "2026-03-16T00:00:00Z",
        endAt: "2026-03-23T00:00:00Z",
        complete: true,
      },
      entries: [entry(1, "private", { profileRef: "ari-12345678" })],
      totalCount: 1,
    });
    api.getRanking.mockResolvedValue(response);
    api.getRankingHeroDetail.mockResolvedValue(heroDetail({ ngTier: null, xpForNextLevel: 0 }));
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard({ ...DEFAULT_RANKING_STATE, period: RankingPeriod.WEEK });
    await board.setProps({ playerId: "player-1" });
    await flushPromises();
    await board.get("button[data-hero-id='hero-1']").trigger("click");
    await flushPromises();

    const detail = board.get(".ranking-row-detail");
    expect(detail.findAll("h2").map((title) => title.text())).toEqual([
      "Ranking (This week)", "Hero career (All time)",
    ]);
    const [period, career] = detail.findAll("dl");
    expect(period?.text()).toContain("Win rate");
    expect(period?.text()).not.toContain("Current level");
    expect(career?.text()).toContain("Current level12");
    expect(career?.text()).not.toContain("NG+ tier");
    expect(detail.find(".ranking-row-detail__progress").exists()).toBe(false);
    expect(detail.text()).not.toContain("0% to level");
    expect(detail.get('a[href="/profiles/ari-12345678?heroId=hero-1"]').text()).toBe(
      "View full run history",
    );
    expect(detail.html()).not.toContain("private");
    board.unmount();
  });

  it.each([true, false])("keeps measured zeroes in hero detail with boss coverage %s", async (bossesCovered) => {
    const api = apiStub();
    api.getRanking.mockResolvedValue(ranking({
      entries: [entry(1, "me", { runs: 0, winRate: 0, lastActivityAt: null })],
    }));
    api.getRankingHeroDetail.mockResolvedValue(heroDetail({
      ngTier: 0,
      createdAt: null,
      xpIntoLevel: 0,
      bossesDefeated: 0,
      bossesCovered,
      deepestFloor: 0,
    }));
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard();
    await board.setProps({ playerId: "player-1" });
    await flushPromises();
    await board.get("button[data-hero-id='hero-1']").trigger("click");
    await flushPromises();

    const detail = board.get(".ranking-row-detail");
    expect(detail.findAll("dt").map((label) => label.text())).toEqual(["Runs", "Current level", "NG+ tier"]);
    expect(detail.findAll("dd").map((value) => value.text())).toEqual(["0", "12", "NG+0"]);
    expect(detail.get(".ranking-row-detail__progress").text()).toContain("0% to level");
    expect(detail.get(".ranking-row-detail__run-list li:last-child").text()).toContain("0 XP");
    expect(detail.findAll(".ui-stat__label").map((label) => label.text())).toEqual(
      bossesCovered ? ["Bosses defeated", "Deepest floor"] : ["Deepest floor"],
    );
    expect(detail.findAll(".ui-stat__value").map((value) => value.text())).toEqual(
      bossesCovered ? ["0", "0"] : ["0"],
    );
    expect(detail.text()).not.toMatch(/unavailable/i);
    board.unmount();
  });

  it("shows each personal rank once, including heroes already on the page", async () => {
    const api = apiStub();
    const first = entry(12, "me", { score: 6849, level: 3 });
    const last = entry(4312, "me", { score: 2549, level: 2 });
    const response = ranking({ totalCount: 4312, me: [first, last] });
    response.entries[11] = first;
    api.getRanking.mockResolvedValue(response);
    useLeaderboardApi.mockReturnValue(api);

    const board = mountBoard();
    expect(board.find(".my-rank").exists()).toBe(false);
    await board.setProps({ playerId: "player-1" });
    await flushPromises();

    const card = board.get(".my-rank");
    expect(card.get("h2").text()).toBe("My Rank");
    expect(card.attributes("aria-labelledby")).toBe(
      card.get("h2").attributes("id"),
    );
    expect(card.findAll("li").map((hero) => hero.get("strong").text())).toEqual(
      [first.heroName, last.heroName],
    );
    expect(card.findAll("dd").map((metric) => metric.text())).toEqual([
      "#12",
      "6,849",
      "3",
      "#4,312",
      "2,549",
      "2",
    ]);
    expect(board.findAll(".podium__place, tbody tr")).toHaveLength(50);
    expect(board.get("tfoot").text()).toContain(last.heroName);
    expect(api.getRanking).toHaveBeenCalledTimes(1);

    await board.setProps({ playerId: null });
    expect(board.find(".my-rank").exists()).toBe(false);
    board.unmount();
  });

  it("uses the filtered rank and keeps score and level when sorting by activity", async () => {
    const api = apiStub();
    const hero = entry(4312, "me", {
      heroClass: HeroClass.MAGE,
      score: 2549,
      level: 2,
    });
    const leader = { ...hero, rank: 1 };
    api.getRanking
      .mockResolvedValueOnce(ranking({ totalCount: 4312, me: [hero] }))
      .mockResolvedValueOnce(
        ranking({ totalCount: 2156, me: [{ ...hero, rank: 2156 }] }),
      )
      .mockResolvedValueOnce(ranking({ entries: [leader], me: [leader] }))
      .mockResolvedValueOnce(ranking());
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard();
    await board.setProps({ playerId: "player-1" });
    await flushPromises();

    await board.get("#ranking-class").setValue(HeroClass.MAGE);
    await flushPromises();
    expect(board.get(".my-rank dd").text()).toBe("#2,156");
    await board.get("#ranking-sort").setValue(RankingSort.LAST_ACTIVITY);
    await flushPromises();
    expect(board.get("thead").text()).not.toContain("Level");
    expect(board.findAll(".my-rank dd").map((item) => item.text())).toEqual([
      "#1",
      "2,549",
      "2",
    ]);

    await board.get("#ranking-class").setValue(HeroClass.WARRIOR);
    await flushPromises();
    expect(board.find(".my-rank").exists()).toBe(false);
    expect(board.find("table").exists()).toBe(true);
    board.unmount();
  });

  it("drops the previous player's card before the next account loads", async () => {
    const api = apiStub();
    const next = Promise.withResolvers<RankingResponse>();
    api.getRanking
      .mockResolvedValueOnce(ranking({ me: [entry(80, "me")] }))
      .mockReturnValueOnce(next.promise);
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard();
    await board.setProps({ playerId: "player-1" });
    await flushPromises();
    expect(board.get(".my-rank").text()).toContain("Hero 80");

    await board.setProps({ playerId: "player-2" });
    expect(board.find(".my-rank").exists()).toBe(false);
    next.resolve(ranking({ me: [] }));
    await flushPromises();
    expect(board.find(".my-rank").exists()).toBe(false);
    expect(board.findAll(".podium__place, tbody tr")).toHaveLength(50);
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
      "50 of 142 (page 1 of 3)",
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
    expect(board.find(".leaderboard__update").exists()).toBe(false);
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

  it("keeps the requested page when ranks change and restarts with the same filters", async () => {
    const api = apiStub();
    const published = "2026-10-21T12:05:00Z";
    const query = {
      ...DEFAULT_RANKING_STATE,
      heroClass: HeroClass.MAGE,
      sort: RankingSort.TOTAL_XP,
      search: "Lantern",
    };
    api.getRanking
      .mockResolvedValueOnce(ranking())
      .mockResolvedValueOnce(
        ranking({ page: 2, consolidatedAt: published, entries: [entry(51)] }),
      )
      .mockResolvedValueOnce(
        ranking({ page: 3, consolidatedAt: published, entries: [entry(101)] }),
      )
      .mockResolvedValueOnce(ranking({ consolidatedAt: published }));
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard(query);
    await board.setProps({ playerId: "player-1" });
    await flushPromises();

    const update = ".leaderboard__update";
    expect(board.find(update).exists()).toBe(false);
    for (const page of [2, 3]) {
      await board
        .get(".ranking-pagination__buttons button:last-child")
        .trigger("click");
      await flushPromises();
      expect(board.props("query")).toEqual({ ...query, page });
      expect(board.get("tbody").text()).toContain(
        page === 2 ? "Hero 51" : "Hero 101",
      );
      expect(board.get(update).text()).toContain("moved between pages");
    }

    await board.get(".leaderboard__update button").trigger("click");
    await flushPromises();
    expect(api.getRanking).toHaveBeenLastCalledWith(query, expect.anything());
    expect(board.find(update).exists()).toBe(false);
    expect(board.get(".ranking-pagination").text()).toContain("page 1 of 3");
    board.unmount();
  });

  it.each([50, 0])(
    "keeps the requested page if a publication leaves only %i heroes",
    async (totalCount) => {
      const api = apiStub();
      api.getRanking
        .mockResolvedValueOnce(ranking({ totalCount: 51 }))
        .mockResolvedValueOnce(
          ranking({
            page: 2,
            consolidatedAt: "2026-10-21T12:05:00Z",
            entries: [],
            totalCount,
          }),
        );
      useLeaderboardApi.mockReturnValue(api);
      const board = mountBoard();
      await board.setProps({ playerId: "player-1" });
      await flushPromises();
      await board
        .get(".ranking-pagination__buttons button:last-child")
        .trigger("click");
      await flushPromises();

      expect(board.props("query").page).toBe(2);
      expect(board.find(".ranking-pagination").exists()).toBe(false);
      const notice = board.get(".leaderboard__update");
      expect(notice.text()).toContain("This page is now empty.");
      expect(notice.get("button").text()).toBe("Back to page 1");
      board.unmount();
    },
  );

  it("uses a shared page as the starting point for each session", async () => {
    const api = apiStub();
    const direct = ranking({ page: 2, entries: [entry(51)] });
    const later = { ...direct, consolidatedAt: "2026-10-21T12:05:00Z" };
    api.getRanking
      .mockResolvedValueOnce({
        ...direct,
        consolidatedAt: "2026-10-21T12:00:00Z",
      })
      .mockResolvedValueOnce(later)
      .mockResolvedValueOnce({
        ...direct,
        consolidatedAt: "2026-10-21T12:10:00Z",
      });
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard({ ...DEFAULT_RANKING_STATE, page: 2 }, direct);
    const update = () => board.find(".leaderboard__update").exists();
    expect(update()).toBe(false);
    await board.setProps({ playerId: "player-1" });
    await flushPromises();
    expect(update()).toBe(false);
    await board.get(".leaderboard__actions button").trigger("click");
    await flushPromises();
    expect(update()).toBe(true);
    await board.setProps({ playerId: "player-2" });
    await flushPromises();
    expect(update()).toBe(false);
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
    expect(headers()).toEqual(["Level", "Total XP", "Score"]);

    await board.get("select#ranking-sort").setValue(RankingSort.WIN_RATE);
    expect(headers()).toEqual(["Level", "Total XP", "Score"]);
    winRateRanking.resolve(
      ranking({ entries: [entry(1, "other", { winRate: 0.5432 }), entry(2)] }),
    );
    await flushPromises();
    expect(headers()).toEqual(["Win rate", "Runs", "Score"]);
    expect(board.get("tbody tr:first-child").text()).toContain("54.3%");
    expect(board.get("tbody tr:last-child").text()).toContain("50.0%");

    api.getRanking.mockResolvedValue(ranking({ me: [entry(80, "me")] }));
    await board.get("select#ranking-sort").setValue(RankingSort.LAST_ACTIVITY);
    await flushPromises();
    expect(headers()).toEqual(["Last activity", "Score"]);
    expect(board.get("tbody time").attributes("datetime")).toBe(
      "2026-10-21T11:57:00Z",
    );
    expect(board.get("tfoot th").attributes("colspan")).toBe("6");
    board.unmount();
  });

  it("takes the available sorts and weights from the published generation", async () => {
    const api = apiStub();
    const catalogue = [
      {
        key: "score",
        label: "Score",
        sortable: true,
        counted: false,
        multiplier: 1,
      },
      {
        key: "total-xp",
        label: "Total XP",
        sortable: false,
        counted: true,
        multiplier: 1,
      },
      {
        key: "wins",
        label: "Boss wins",
        sortable: true,
        counted: true,
        multiplier: 5,
      },
      {
        key: "damage",
        label: "Damage",
        sortable: false,
        counted: false,
        multiplier: 1,
      },
    ];
    const winner = entry(1, "me", { score: 125, totalXp: 100, sortValue: 5 });
    api.getRanking.mockResolvedValue(ranking({ catalogue, entries: [winner] }));
    useLeaderboardApi.mockReturnValue(api);
    const board = mountBoard();
    await board.setProps({ playerId: "player-1" });
    await flushPromises();

    const options = board.findAll("#ranking-sort option");
    expect(options.map((option) => option.text())).toEqual([
      "Score",
      "Boss wins",
    ]);
    expect(board.get("thead [aria-sort]").text()).toBe("Score");
    expect(board.get('[data-statistic="total-xp"]').text()).toBe("100");
    expect(board.get('[data-statistic="score"]').text()).toBe("125");
    expect(board.get(".leaderboard__formula").text()).toBe(
      "Score = Total XP + Boss wins × 5",
    );
    await board.get("#ranking-sort").setValue("wins");
    await flushPromises();
    expect(api.getRanking).toHaveBeenLastCalledWith(
      expect.objectContaining({ sort: "wins" }),
      expect.anything(),
    );
    expect(board.get("thead [aria-sort]").text()).toBe("Boss wins");
    expect(board.get('[data-statistic="wins"]').text()).toBe("5");
    expect(board.get('[data-statistic="score"]').text()).toBe("125");

    api.getRanking.mockResolvedValue(
      ranking({
        catalogue: catalogue.map((rule) =>
          rule.key === "wins" ? { ...rule, multiplier: 2 } : rule,
        ),
        entries: [{ ...winner, score: 110 }],
      }),
    );
    await board.get(".leaderboard__actions button").trigger("click");
    await flushPromises();
    expect(board.get('[data-statistic="score"]').text()).toBe("110");
    expect(board.get(".leaderboard__formula").text()).toBe(
      "Score = Total XP + Boss wins × 2",
    );
    board.unmount();
  });

  it.each(["games_completed", "invalid"])(
    "rejects a shared sort %s and allows a return to the default",
    async (sort) => {
      const api = apiStub();
      api.getRanking.mockRejectedValueOnce(
        new GatewayError(400, { code: "BAD_REQUEST", message: "Bad request" }),
      );
      useLeaderboardApi.mockReturnValue(api);
      const board = mountBoard({ ...DEFAULT_RANKING_STATE, sort });
      await board.setProps({ playerId: "player-1" });
      await flushPromises();
      expect(board.text()).toContain(
        "This statistic is unavailable for sorting.",
      );
      expect(board.find(".leaderboard__empty").exists()).toBe(false);
      await board.get("#ranking-sort").setValue("score");
      await flushPromises();
      expect(board.get("thead [aria-sort]").text()).toBe("Score");
      board.unmount();
    },
  );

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
