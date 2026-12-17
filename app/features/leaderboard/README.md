# Hero leaderboard

`/leaderboard` defaults to the all-time ranking by score, with 50 heroes per page. Class, period, search, sort and pagination live in the URL. The server calls `GET /api/leaderboard/v1/public` anonymously and puts the fields needed by the table in the Nuxt payload. Visitors can change these controls and refresh the results without signing in.

The site compares `consolidatedAt` across pages. If another ranking is published while a visitor or a signed-in player is browsing, the requested page stays visible. A notice explains that heroes may have moved between pages. **Back to page 1** starts again with the current ranking and keeps the selected class, period, search and sort.

The API publishes a `catalogue` with each ranking. Only `sortable` keys appear in the selector. The information panel shows the current `counted` statistics and their multipliers. Each row displays the published `score` separately from `totalXp`. When a new counter is sortable, the table uses the catalogue label and the row's `sortValue`. The client preserves the server's ordering and sends shared sort links to the API for validation. A rejected sort returns HTTP 400 and the page offers a return to the default ranking.

Once Keycloak establishes a session in the browser, the same table reads `GET /api/leaderboard/v1/heroes` with the access token and the same query. The response highlights the player's heroes and pins their off-page ranks. Hero details load when a row is expanded. Changing or ending the session discards the personal view.

**My Rank** shows the rank, published score and level of each hero in the signed-in response's `me` list, including heroes already on the current page. It uses the order and ranks returned for the current filters and sort. The card shares the table's response and requires no additional requests. It is absent for visitors and for players with no matching hero.

Signed-in players can follow **My hero statistics** to `/leaderboard/statistics`. The page reads the player's roster from `GET /api/player/v1/me/heroes`, selects the active hero or the first available hero and calls `GET /api/leaderboard/v1/players/me/heroes/{heroId}/statistics`. The hero selector changes the statistics in place. The page groups recorded values and labels demonstration data.

The browser uses `NUXT_PUBLIC_API_GATEWAY_URL` for both public and signed-in requests. Set `NUXT_API_GATEWAY_SERVER_URL` when the browser uses a relative URL or the Nuxt server reaches the Gateway at a different address.

Signed-in players can open a player's name at `/leaderboard/players/{playerId}`.
The `me` alias opens their own profile. The expanded hero row links to the same
page with `?heroId=…` and focuses that hero's history. Profiles show all active
heroes, all-time ranks and 20 completed runs per page, newest first. Changing
hero or outcome starts at page 1. The floor is the final dungeon floor for the
party. XP is the sum of recorded combat credits for the selected hero in that run.

The browser calls `GET /api/leaderboard/v1/players/{playerId}/profile` after
authentication and discards results on navigation or session changes.
