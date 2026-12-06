# Hero leaderboard

`/leaderboard` defaults to the all-time ranking by total XP, with 50 heroes per page. Class, period, search, sort and pagination live in the URL. The server calls `GET /api/leaderboard/v1/public` anonymously and puts the fields needed by the table in the Nuxt payload. Visitors can change these controls and refresh the results without signing in.

Once Keycloak establishes a session in the browser, the same table reads `GET /api/leaderboard/v1/heroes` with the access token and the same query. The response highlights the player's heroes and pins their off-page ranks. Hero details load when a row is expanded. Changing or ending the session discards the personal view.

Signed-in players can follow **My hero statistics** to `/leaderboard/statistics`. The page reads the player's roster from `GET /api/player/v1/me/heroes`, selects the active hero or the first available hero and calls `GET /api/leaderboard/v1/players/me/heroes/{heroId}/statistics`. The hero selector changes the statistics in place. The page groups recorded values and labels demonstration data.

The browser uses `NUXT_PUBLIC_API_GATEWAY_URL` for both public and signed-in requests. Set `NUXT_API_GATEWAY_SERVER_URL` when the browser uses a relative URL or the Nuxt server reaches the Gateway at a different address.
