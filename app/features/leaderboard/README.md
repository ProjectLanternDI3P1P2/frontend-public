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

The game and the signed-in leaderboard link to `/leaderboard/statistics?section=achievements` to show the journal first. Older links with `#achievement-title` also work when the fragment reaches the page. Other visits keep the all-time overview first.

**All statistics** calls `GET /api/leaderboard/v1/players/me/heroes/{heroId}/statistics/explorer?category=1&locale=en`. Each read returns 312 labels in 17 categories and measurements for the selected category. Search and scope filters run locally, without putting terms in URLs or browser storage. Selecting a result loads its category and focuses the measurement. Each row specifies its hero, account or wallet scope and offers a breakdown when multiple measurements exist. Partial and unavailable data stay distinct from measured zeroes. The panel formats decimal strings without loss of precision and displays timestamps in UTC.

### Achievement journal

| Scope | Private request | Contents |
| --- | --- | --- |
| Hero | `GET /api/leaderboard/v1/players/me/heroes/{heroId}/achievements` | 36 shared definitions plus 8 for the hero’s class when known. The class filter isolates those 8. |
| Account | `GET /api/leaderboard/v1/players/me/achievements` | 40 definitions shared across heroes. The account read starts independently of the roster and remains available with no active hero. |

On a first visit, listing heroes can create the Player profile. The account request runs in parallel. If its first response is HTTP 403, the journal waits for a successful initial roster response, including an empty roster, and retries once for the same signed-in account. A second denial offers a manual retry. Changing accounts or signing out cancels the pending read.

Each scope has its own completion bar, latest grant, rarest active grant, text search, status and rarity order. Counts come from the returned active definitions. The rarest-first order uses only published rates for the current population and puts missing rates and retired definitions last. Retired grants keep their original award dates and stay outside the completion denominator. A grant requires `grantedAt`, even at the target. An unknown measurement displays as unavailable. When `classProgress` is present, the journal lists Warrior, Mage and Shaman, including any remaining classes. An empty array means all three remain.

The journal uses the server’s `labelEn` and full `conditionEn` including the target. Local text covers legacy responses for the original 36 hero rules. A missing translation never exposes a metric key. During a rolling upgrade the hero endpoint can still return unscoped items. The account endpoint must return `scope: "player"` on each item.

All private reads use an authenticated session and bypass the HTTP cache. The overview, explorer and both achievement lists poll every 30 seconds in a visible tab and on return to it. Switching heroes clears the hero filters and cancels outstanding hero requests while keeping the account publication and filters. Signing out or changing accounts discards both. Each scope can retry a failed request separately. Access denial clears the affected publication. A transient failure leaves the last successful response visible with a warning.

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
