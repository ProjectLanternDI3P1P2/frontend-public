# Hero leaderboard

`/leaderboard` renders the all-time ranking by total XP. The first three ranks carry medals in the table. Pagination uses the `page` URL parameter and requests ten heroes at a time. The server calls `GET /api/leaderboard/v1/public` anonymously and puts the fields needed by the table in the Nuxt payload.

Once Keycloak establishes a session in the browser, the same table reads `GET /api/leaderboard/v1/heroes` with the access token. Class, period, search and sort live in the URL. The response highlights the player's heroes and pins their off-page ranks. Hero details and their score facts each load when opened. Changing or ending the session discards the personal view.

Opening **My hero statistics** reads the player's roster from `GET /api/player/v1/me/heroes`. It selects the active hero or the first available hero and calls `GET /api/leaderboard/v1/players/me/heroes/{heroId}/statistics`. The hero selector changes the statistics in place. The panel groups recorded values and labels demonstration data.

The browser uses `NUXT_PUBLIC_API_GATEWAY_URL` for both public and signed-in requests. Set `NUXT_API_GATEWAY_SERVER_URL` when the browser uses a relative URL or the Nuxt server reaches the Gateway at a different address.
