const publicRankingPath = "/api/leaderboard/v1/public";
const defaultQuery = {
  period: "all-time",
  page: "1",
  pageSize: "50",
  includeVisuals: "true",
};
const browserOrigin = new URL(Cypress.config("baseUrl")!).origin;

function rankingSession() {
  const issuedAt = Math.floor(Date.now() / 1000);
  const claims = {
    sub: "test-player",
    preferred_username: "gateway-tester",
    iat: issuedAt,
    exp: issuedAt + 300,
  };
  const encode = (value: object) =>
    btoa(JSON.stringify(value))
      .replace(/=+$/, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  const token = `${encode({ alg: "RS256" })}.${encode(claims)}.test`;

  cy.intercept("GET", "/api/auth/config").as("keycloakConfig");
  cy.intercept("POST", "/auth/realms/lantern/protocol/openid-connect/token", {
    access_token: token,
    refresh_token: token,
  });

  function visit(path: string) {
    cy.visit(path, {
      onBeforeLoad(window) {
        window.sessionStorage.setItem(
          "lantern.keycloak.tokens",
          JSON.stringify({ token, refreshToken: token }),
        );
      },
    });
  }
  return { issuedAt, token, visit };
}

describe("leaderboard in a production build", () => {
  it("renders a direct visit with ranking data from the SSR Gateway", () => {
    cy.request("/leaderboard")
      .its("body")
      .should("match", />Gateway ranking hero</);
    cy.visit("/leaderboard");
    cy.contains("table", "Gateway ranking hero").should("be.visible");
    cy.get("table .ranking-hero-sprite [data-slot='weapon']").should("have.length", 1);
    cy.get("table .ranking-hero-sprite [data-slot='shield']").should("not.exist");
  });

  it("renders public run history and keeps filters in the URL without logging in", () => {
    const path = "/profiles/gateway-12345678";
    cy.request(path).then(({ body }) => {
      const html = new DOMParser().parseFromString(body, "text/html");
      expect(html.querySelector("h1")?.textContent).to.equal("Gateway player");
      expect(html.querySelector(".runs")?.textContent).to.contain("Floor 4");
    });
    cy.intercept(
      {
        method: "GET",
        pathname: "/api/leaderboard/v1/public/players/gateway-12345678",
      },
      (req) => {
        expect(req.headers).not.to.have.property("authorization");
        req.reply({ fixture: "public-profile.json" });
      },
    ).as("profile");
    cy.visit("/leaderboard");
    cy.contains("button", "Sign in").should("be.enabled");
    cy.contains("a", "Gateway player").click();
    cy.location("pathname").should("eq", path);
    cy.wait("@profile");
    cy.get("#history-outcome").select("victory");
    cy.wait("@profile")
      .its("request.query")
      .should("deep.equal", { outcome: "victory", page: "1", includeVisuals: "true" });
    cy.location("search").should("eq", "?outcome=victory");
    cy.get("#history-party").select("group");
    cy.wait("@profile")
      .its("request.query")
      .should("deep.equal", { outcome: "victory", party: "group", page: "1", includeVisuals: "true" });
    cy.location("search").should("eq", "?outcome=victory&party=group");
    cy.contains(".runs", "+340 XP").should("be.visible");
    cy.contains(".runs", "Group of 3").should("be.visible");
    cy.contains(".runs a", "Rune").should("have.attr", "href", "/profiles/bea-12345678");
    cy.get("#confirm-account-deletion").should("not.exist");
  });

  it("opens the signed-in player's profile and deletion controls from Account", () => {
    const { token, visit } = rankingSession();
    cy.intercept(
      {
        method: "GET",
        pathname: "/api/leaderboard/v1/players/me/profile",
      },
      (req) => {
        expect(req.headers.authorization).to.equal(`Bearer ${token}`);
        req.reply({ fixture: "public-profile.json" });
      },
    ).as("mine");
    visit("/");
    cy.get('header button[aria-label="Account menu for gateway-tester"]')
      .click()
      .should("have.attr", "aria-expanded", "true");
    cy.get('nav[aria-label="Account shortcuts"] a[href="/account"]').click();
    cy.location("pathname").should("eq", "/account");
    cy.wait("@mine");
    cy.get("h1").should("have.text", "Gateway player");
    cy.get('label[for="confirm-account-deletion"]').should("be.visible");
    cy.get("#history-outcome").select("victory");
    cy.wait("@mine").its("request.query.outcome").should("eq", "victory");
    cy.location("search").should("eq", "?outcome=victory");
  });

  it("opens Account on first sign-in without visiting hero statistics", () => {
    const { token, visit } = rankingSession();
    let profileExists = false;
    cy.intercept("GET", "/api/player/v1/me/heroes", { body: [] }).as("roster");
    cy.intercept("POST", "/api/player/v1/me/profile", (req) => {
      expect(req.headers.authorization).to.equal(`Bearer ${token}`);
      profileExists = true;
      req.reply({ publicHandle: "new-12345678" });
    }).as("firstVisit");
    cy.intercept(
      {
        method: "GET",
        pathname: "/api/leaderboard/v1/players/me/profile",
      },
      (req) => {
        expect(req.headers.authorization).to.equal(`Bearer ${token}`);
        if (!profileExists) {
          req.reply(404);
          return;
        }
        req.reply({
          displayName: "New player",
          publicHandle: "new-12345678",
          newGamePlusLevel: 0,
          completedSessionCount: 0,
          heroes: [],
          runs: [],
          page: 1,
          pageSize: 20,
          totalCount: 0,
          isDemo: false,
        });
      },
    );
    visit("/leaderboard/players/me");
    cy.wait("@firstVisit");
    cy.location("pathname").should("eq", "/account");
    cy.get("h1").should("have.text", "New player");
    cy.contains("No active heroes.").should("be.visible");
    cy.contains("No runs recorded yet.").should("be.visible");
    cy.get("@roster.all").should("have.length", 0);
  });

  it("returns uncached 404 and 503 profile pages", () => {
    for (const [ref, status, title] of [
      ["unknown", 404, "Player not found"],
      ["unavailable", 503, "Player profile unavailable"],
    ] as const) {
      cy.request({ url: `/profiles/${ref}`, failOnStatusCode: false }).then(
        (response) => {
          expect(response.status).to.equal(status);
          expect(response.headers["cache-control"]).to.include("no-store");
          expect(response.body).to.include(title);
        },
      );
    }
  });

  it("keeps the class from a shared link before and after hydration", () => {
    const link = "/leaderboard?class=warrior";
    cy.request(link).then(({ body }) => {
      const html = new DOMParser().parseFromString(body, "text/html");
      const select = html.querySelector<HTMLSelectElement>("#ranking-class");
      expect(select?.value).to.equal("warrior");
      expect(select?.selectedOptions[0]?.text).to.equal("Warrior");
    });

    cy.visit(link);
    cy.contains("button", "Sign in").should("be.enabled");
    cy.get("#ranking-class").should("have.value", "warrior");
    cy.get("#ranking-class option:selected").should("have.text", "Warrior");

    cy.intercept({ method: "GET", pathname: publicRankingPath }, {
      fixture: "public-ranking.json",
    }).as("allClasses");
    cy.get("#ranking-class").select("All classes");
    cy.wait("@allClasses").its("request.query").should("deep.equal", defaultQuery);
    cy.location("search").should("eq", "");
    cy.get("#ranking-class").should("have.value", "all");
  });

  it("shows the published score independently of XP and offers only sortable counters", () => {
    cy.fixture("public-ranking.json").then((ranking) => {
      ranking.entries[0].sortValue = 10;
      cy.intercept({ method: "GET", pathname: publicRankingPath }, {
        body: ranking,
      }).as("sortedRanking");
    });
    cy.visit("/leaderboard");
    cy.contains("button", "Sign in").should("be.enabled");
    cy.get("thead [aria-sort=descending]").should("have.text", "Score");
    cy.get("tbody [data-statistic=total-xp]").should("have.text", "9,000");
    cy.get("tbody [data-statistic=score]").should("have.text", "9,500");
    cy.get("#ranking-sort option[value=games_completed]").should("not.exist");
    cy.get("#ranking-sort").select("dungeons_completed");
    cy.wait("@sortedRanking")
      .its("request.query")
      .should("deep.equal", { ...defaultQuery, sort: "dungeons_completed" });
    cy.location("search").should("eq", "?sort=dungeons_completed");
    cy.get("thead [aria-sort=descending]").should("have.text", "Dungeons won");
    cy.get("tbody [data-statistic=dungeons_completed]").should("have.text", "10");
    cy.get("tbody [data-statistic=score]").should("have.text", "9,500");
  });

  it("uses the current origin when navigating from the prerendered home page", () => {
    // The client retries a read twice on its own before it shows the error (ADR-FE-017).
    let failures = 0;
    cy.intercept({ method: "GET", pathname: publicRankingPath }, (request) => {
      expect(new URL(request.url).origin).to.equal(browserOrigin);
      expect(request.headers).not.to.have.property("authorization");
      if (request.query.sort === "win-rate" && failures < 3) {
        failures++;
        request.reply({ statusCode: 503 });
        return;
      }
      request.reply({ fixture: "public-ranking.json" });
    }).as("ranking");

    cy.visit("/");
    // Keycloak initializes after Nuxt is ready and the links are interactive.
    cy.contains("button", "Sign in").should("be.enabled");
    cy.document().then((document) => {
      document.documentElement.dataset.e2eNavigation = "home";
    });
    cy.contains("a", /^Leaderboard$/).click();
    cy.location("pathname").should("eq", "/leaderboard");
    cy.get("html").should("have.attr", "data-e2e-navigation", "home");
    cy.wait("@ranking").its("request.query").should("deep.equal", defaultQuery);
    cy.contains("table", "Gateway ranking hero").should("be.visible");

    cy.contains("button", "Next page").click();
    cy.wait("@ranking")
      .its("request.query")
      .should("deep.equal", { ...defaultQuery, page: "2" });

    cy.get("#ranking-class").select("warrior");
    cy.wait("@ranking")
      .its("request.query")
      .should("deep.equal", { ...defaultQuery, class: "warrior" });

    cy.get("#ranking-sort").select("win-rate");
    cy.wait("@ranking")
      .its("request.query")
      .should("deep.equal", { ...defaultQuery, class: "warrior", sort: "win-rate" });
    cy.contains("button", "Retry").click();
    cy.wait("@ranking")
      .its("request.query")
      .should("deep.equal", { ...defaultQuery, class: "warrior", sort: "win-rate" });
    cy.contains("table", "Gateway ranking hero").should("be.visible");
  });

  it("keeps page 2 after a publication and offers a return to the new first page", () => {
    cy.fixture("public-ranking.json").then((ranking) => {
      const hero = ranking.entries[0];
      const last = { ...hero, rank: 51, heroId: "last", heroName: "Last hero" };
      const leader = { ...hero, heroId: "leader", heroName: "New leader" };
      cy.intercept({ method: "GET", pathname: publicRankingPath }, (request) => {
        expect(request.headers).not.to.have.property("authorization");
        request.reply({
          ...ranking,
          consolidatedAt: "2026-12-16T12:05:00Z",
          entries: [request.query.page === "2" ? last : leader],
        });
      }).as("ranking");
    });

    // The initial HTML uses the original SSR fixture. Browser requests get the new ranking.
    cy.visit("/leaderboard");
    cy.contains("button", "Sign in").should("be.enabled");
    cy.contains("table", "Gateway ranking hero").should("be.visible");
    cy.get(".leaderboard__update").should("not.exist");

    cy.contains("button", "Next page").click();
    cy.wait("@ranking")
      .its("request.query")
      .should("deep.equal", { ...defaultQuery, page: "2" });
    cy.location("search").should("eq", "?page=2");
    cy.contains("table", "Last hero").should("be.visible");
    cy.get(".leaderboard__update[role=status]")
      .should("be.visible")
      .contains("button", "Back to page 1")
      .click();

    cy.wait("@ranking").its("request.query").should("deep.equal", defaultQuery);
    cy.location("search").should("eq", "");
    cy.contains("table", "New leader").should("be.visible");
    cy.get(".leaderboard__update").should("not.exist");
  });

  it("adds a keyboard stop only when the ranking needs horizontal scrolling", () => {
    const region = 'section[aria-label="Hero ranking"]';
    cy.viewport(320, 640);
    cy.visit("/leaderboard");
    cy.get(region).should("have.attr", "tabindex", "0");
    cy.get(region).focus().should("have.focus");
    cy.get(".ranking-trend").should("have.attr", "aria-hidden", "true");
    cy.contains(".ranking-trend + .visually-hidden", "No change");
    cy.viewport(1280, 800);
    cy.get(region).should("not.have.attr", "tabindex");
  });

  it("shows My Rank inside and outside the top 50 and hides it without a matching hero", () => {
    const { token, visit } = rankingSession();
    cy.fixture("public-ranking.json").then((ranking) => {
      const hero = ranking.entries[0];
      const mage = { ...hero, heroClass: "mage", playerId: "me" };
      const first = {
        ...mage,
        heroId: "first",
        heroName: "Elric Dorne",
        rank: 12,
        score: 6849,
        level: 3,
      };
      const last = {
        ...mage,
        heroId: "last",
        heroName: "Dara Brume",
        rank: 4312,
        score: 2549,
        level: 2,
      };
      const entries = Array.from({ length: 50 }, (_, i) => ({
        ...hero,
        heroClass: "mage",
        heroId: `hero-${i}`,
        heroName: `Hero ${i + 1}`,
        rank: i + 1,
        score: 6860 - i,
      }));
      entries[0] = hero;
      entries[11] = first;
      const pathname = "/api/leaderboard/v1/heroes";
      cy.intercept({ method: "GET", pathname }, (request) => {
        expect(request.headers.authorization).to.equal(`Bearer ${token}`);
        const warriors = request.query.class === "warrior";
        request.reply({
          ...ranking,
          status: "live",
          statusDetail: null,
          page: 1,
          pageSize: 50,
          totalCount: warriors ? 1 : 4312,
          entries: warriors ? ranking.entries : entries,
          me: warriors ? [] : [first, last],
        });
      }).as("personalRanking");
    });

    visit("/leaderboard");
    cy.wait("@personalRanking")
      .its("request.query")
      .should("deep.equal", defaultQuery);
    cy.get(".podium__place").should("have.length", 3);
    cy.get("tbody tr").should("have.length", 47);
    cy.contains("tbody", "Elric Dorne");
    cy.contains("tfoot", "Dara Brume");
    cy.contains(".my-rank h2", "My Rank").should("be.visible");
    cy.get(".my-rank li").should("have.length", 2);
    for (const [name, rank, score, level] of [
      ["Elric Dorne", "#12", "6,849", "3"],
      ["Dara Brume", "#4,312", "2,549", "2"],
    ] as const) {
      cy.contains(".my-rank li", name).within(() => {
        cy.contains("dt", "Rank").next("dd").should("have.text", rank);
        cy.contains("dt", "Score").next("dd").should("have.text", score);
        cy.contains("dt", "Level").next("dd").should("have.text", level);
      });
    }

    cy.get("#ranking-class").select("warrior");
    cy.wait("@personalRanking")
      .its("request.query")
      .should("deep.equal", { ...defaultQuery, class: "warrior" });
    cy.get(".my-rank").should("not.exist");
    cy.contains("tbody", "Gateway ranking hero").should("be.visible");
  });

  it("opens private statistics from Account and refreshes the selected hero on the current origin", () => {
    const { issuedAt, token, visit } = rankingSession();
    cy.request("/account/statistics")
      .its("body")
      .should("contain", "Checking your session");

    cy.intercept({ method: "GET", pathname: "/api/leaderboard/v1/players/me/profile" }, { fixture: "public-profile.json" });
    const heroesPath = "/api/player/v1/me/heroes";
    cy.intercept({ method: "GET", pathname: heroesPath }, (request) => {
      expect(request.url).to.equal(`${browserOrigin}${heroesPath}`);
      expect(request.headers.authorization).to.equal(`Bearer ${token}`);
      request.reply([
        { id: "private-hero", name: "Private hero", isSelected: true },
      ]);
    }).as("heroes");

    cy.clock(Date.now(), ["setInterval", "clearInterval"]);
    let published = false;
    const statisticsPath =
      "/api/leaderboard/v1/players/me/heroes/private-hero/statistics/explorer";
    cy.intercept({ method: "GET", pathname: statisticsPath }, (request) => {
      expect(new URL(request.url).origin).to.equal(browserOrigin);
      expect(request.headers.authorization).to.equal(`Bearer ${token}`);
      request.reply({
        heroId: "private-hero",
        category: 1,
        asOf: new Date((issuedAt - (published ? 0 : 4 * 3600)) * 1000).toISOString(),
        items: [
          {
            key: "games_completed",
            family: "Ranking",
            category: 1,
            scope: "hero",
            unit: "number",
            label: "Games completed",
            status: "available",
            values: [{ label: null, value: published ? "4" : "3" }],
          },
          {
            key: "dungeons_completed",
            family: "Ranking",
            category: 1,
            scope: "hero",
            unit: "number",
            label: "Dungeons won",
            status: "available",
            values: [{ label: null, value: published ? "1" : "0" }],
          },
        ],
      });
    }).as("statistics");

    visit("/account");
    cy.wait("@keycloakConfig").its("response.body").should("deep.equal", {
      url: "/auth",
      realm: "lantern",
      clientId: "lantern-public",
    });
    cy.get('nav[aria-label="Account"] a[href="/account/statistics"]').click();
    cy.location("pathname").should("eq", "/account/statistics");
    cy.wait("@heroes");
    cy.wait("@statistics");
    cy.get(".ui-filter-bar #statistics-hero option:selected").should("have.text", "Private hero");
    cy.get(".ui-filter-bar__clear").should("be.disabled");
    cy.get('nav[aria-label="Account"] a[href="/account/achievements"]').should("be.visible");
    cy.get("#measurement-games_completed .measurement__single").should("have.text", "3");
    cy.get("#measurement-dungeons_completed .measurement__single").should("have.text", "0");
    cy.contains("time", "Updated 4 h ago").should("be.visible");

    cy.then(() => {
      published = true;
    });
    cy.tick(30_000);
    cy.wait("@statistics");
    cy.get("#measurement-games_completed .measurement__single").should("have.text", "4");
    cy.get("#measurement-dungeons_completed .measurement__single").should("have.text", "1");
    cy.contains("time", "Updated just now").should("be.visible");
  });

  it("preserves the full account destination when sign-in is required", () => {
    const destination = "/account/statistics?hero=private-hero#measurement-games_completed";
    cy.visit(destination);
    cy.location("pathname").should("eq", "/auth");
    cy.location("search").should((search) => {
      expect(new URLSearchParams(search).get("redirect")).to.equal(destination);
    });
    cy.get("main h1").should("have.text", "Sign in to access the game");
    cy.contains("main button", "Sign in").should("be.enabled");
  });

  it("resolves bookmarked achievement links before asking for sign-in", () => {
    cy.visit("/leaderboard/statistics?section=achievements");
    cy.location("pathname").should("eq", "/auth");
    cy.location("search").should((search) => {
      expect(new URLSearchParams(search).get("redirect")).to.equal("/account/achievements");
    });
    cy.visit("/leaderboard/statistics#achievement-title");
    cy.location("pathname").should("eq", "/auth");
    cy.location("search").should((search) => {
      expect(new URLSearchParams(search).get("redirect")).to.equal("/account/achievements");
    });
  });
});
