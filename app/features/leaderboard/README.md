# Hero leaderboard

`/leaderboard` defaults to the all-time ranking by score, with 50 heroes per page. Class, period, search, sort and pagination live in the URL. The server calls `GET /api/leaderboard/v1/public` anonymously and puts the fields needed by the table in the Nuxt payload. Visitors can change these controls and refresh the results without signing in.

Weekly periods begin at 00:00 UTC on Monday. Seasons follow UTC calendar quarters. Both anonymous and authenticated views require matching `periodInfo.kind` for these windows. The page shows the exact `startAt` and exclusive `endAt` in the viewer’s timezone after hydration, flags incomplete coverage and leaves unpublished periods empty. Only the all-time view accepts legacy responses without period metadata.

Rank movements compare successive publications of the same period under the same rules. When there is no comparable publication, the trend is unavailable.

The site compares `consolidatedAt` across pages. If another ranking is published while a visitor or a signed-in player is browsing, the requested page stays visible. A notice explains that heroes may have moved between pages. **Back to page 1** starts again with the current ranking and keeps the selected class, period, search and sort.

The API publishes a `catalogue` with each ranking. Only `sortable` keys appear in the selector. The information panel shows the current `counted` statistics and their multipliers. Each row displays the published `score` separately from `totalXp`. When a new counter is sortable, the table uses the catalogue label and the row's `sortValue`. A counted component with `covered: false` marks the displayed score as partial and lists the unavailable inputs. The client preserves the server's ordering and sends shared sort links to the API for validation. A rejected sort returns HTTP 400 and the page offers a return to the default ranking.

Once Keycloak establishes a session in the browser, the same table reads `GET /api/leaderboard/v1/heroes` with the access token and the same query. The response highlights the player's heroes and pins their off-page ranks. Hero details load when a row is expanded. Changing or ending the session discards the personal view.

**My Rank** shows the rank, published score and level of each hero in the signed-in response's `me` list, including heroes already on the current page. It uses the order and ranks returned for the current filters and sort. The card shares the table's response and requires no additional requests. It is absent for visitors and for players with no matching hero.

Signed-in players can follow **My hero statistics** to `/leaderboard/statistics`. The page reads the player's roster from `GET /api/player/v1/me/heroes`, selects the active hero or the first available hero and calls `GET /api/leaderboard/v1/players/me/heroes/{heroId}/statistics`. The hero selector changes the statistics in place. The page shows the all-time scope, consolidation time and demo status. It
keeps explicit zeroes for all six projected counters (`lobbies_joined`,
`games_completed`, `dungeons_started`, `dungeons_completed`, `runs_solo`,
`runs_in_party`). A missing or invalid value stays hidden. This also applies to newly published counters in the local display catalogue.

The game links to `/leaderboard/statistics?section=achievements` to show achievements immediately below the hero selector after sign-in. Older links with `#achievement-title` also work when the fragment reaches the page. Other visits keep the all-time overview first.

**All statistics** calls `GET /api/leaderboard/v1/players/me/heroes/{heroId}/statistics/explorer?category=1&locale=en`. Each read returns 312 labels in 17 categories and measurements for the selected category. Search and scope filters run locally, without putting terms in URLs or browser storage. Selecting a result loads its category and focuses the measurement. Each row specifies its hero, account or wallet scope and offers a breakdown when multiple measurements exist. Partial and unavailable data stay distinct from measured zeroes. The panel formats decimal strings without loss of precision and displays timestamps in UTC.

The same private page reads `GET /api/leaderboard/v1/players/me/heroes/{heroId}/achievements` separately. It shows the published condition, progress when measured, coverage and unlock rate when available. `grantedAt` identifies an earned achievement. A retired or replaced rule retains the original award and date. The browser requests these data only after authentication, bypasses the HTTP cache, discards unneeded fields such as evidence and cancels outstanding requests on hero or account changes. A failed request can be retried independently. The overview, explorer and achievements poll every 30 seconds in a visible tab and on return to it. An access denial clears the previous private data. A transient failure leaves the last successful response visible with a warning.

Achievement summaries count active rule versions returned by the API. Retired grants remain visible outside the completion denominator. The latest grant uses its actual date. The rarest active grant uses only published rates from the current response. All 36 initial rules have English titles keyed by definition and version. Players can search titles and conditions and filter by status. Future versions retain their server label. A condition without a known translation is marked unavailable. An unknown metric key is never printed.

The expanded row separates runs, win rate and activity for the selected period from career progress, the latest four runs, highest floor and boss totals. The level is a career value. The ranking page dates its publication and period, while individual runs carry their own end dates. A missing NG+ tier, unknown party size or unavailable XP target remains unknown.

The browser uses `NUXT_PUBLIC_API_GATEWAY_URL` for both public and signed-in requests. Set `NUXT_API_GATEWAY_SERVER_URL` when the browser uses a relative URL or the Nuxt server reaches the Gateway at a different address.

`LeaderboardPodium.vue` stands the first three of page 1 on steps; the table goes on from
the fourth. Without a complete top three (other pages, narrow searches) everyone stays in
the table.

Anyone can follow a player name to `/profiles/{ref}`. Published rankings carry
`profileRef` for linked heroes. A missing reference leaves the name as text.
The server reads `GET /api/leaderboard/v1/public/players/{ref}` without a token,
including when a viewer is signed in. Links use public handles only.
UUIDs are rejected before the request and never used for canonical links. **Account** in the site navigation shows the same
profile interface for the signed-in player using the authenticated `me` endpoint.
If no profile exists on the first visit, the browser calls
`POST /api/player/v1/me/profile` to create the player record before reloading
the signed-in profile, even when the player has no heroes or runs.

Profiles show active heroes, all-time ranks, XP, wins and bosses. History
includes 20 runs per page with completion date, outcome, final floor, XP
and starting party size. Only teammates with a public handle appear by name.
The profile and hero detail use `bossesCovered` to distinguish a confirmed
zero from unavailable boss statistics. Legacy responses with no coverage
flag show a zero as unknown.
The URL preserves `heroId`, `outcome`, `party` (`solo` or `group`) and `page`.
The server filters before pagination. Changing a filter
starts at page 1. Unknown or removed profiles return 404. On a service failure,
the page returns 503 and offers a retry without exposing upstream details.
