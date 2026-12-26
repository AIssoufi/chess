# The server

## E-mails

Better Auth sends the confirmation and the password reset e-mails through Resend, on its free
plan (100 e-mails a day, 3,000 a month), with the account the maintainer already has. The Worker
calls its HTTP API with `fetch`, so no SDK is bundled; the API key is a Worker secret
(`RESEND_API_KEY`), and `mail.issoufi.fr` is verified in Resend through its DNS records on
Cloudflare. The e-mails are plain HTML written for the game, in French, sent from
`noreply@mail.issoufi.fr`, the domain that the other sites of the maintainer share, since the free
plan of Resend verifies 3 domains at most (#411).

## Worker entry

Cloudflare serves a request that matches a built file without running the Worker. Any other request
reaches its code (`not_found_handling: "none"`), which answers a navigation with the page of the
app: 200 on a route of the app, 404 elsewhere. `run_worker_first: ["/api/*"]` makes the API always
reach the code, and online play adds `/ws/*` to it.

Requests to `/api/auth/*` go to Better Auth
([0016](../decisions/0016-authenticate-with-better-auth.md)), the rest of `/api/*` to small REST
handlers. `/ws/lobby` and `/ws/game/:id`, not built yet, are upgraded to WebSockets and handed to
the Durable Object that owns them. The Worker checks the session cookie before the hand-over and
passes the user (or the guest pseudo) to the object.

## REST endpoints

The endpoints that the design needs. `apps/server/src/api/serveApi.js` says which ones answer today.

| Method and path                                    | Use                                                                              |
| -------------------------------------------------- | -------------------------------------------------------------------------------- |
| `GET /api/me`                                      | Session user, pseudo, ratings, settings                                          |
| `PATCH /api/me`                                    | Pseudo, settings (theme, board colors, sounds…)                                  |
| `GET /api/players/:pseudo`                         | Public profile                                                                   |
| `GET /api/players/:pseudo/rating-history?cadence=` | Points of the rating chart                                                       |
| `GET /api/games?cursor=`                           | History of the session user, 10 per page, and the number of games; filters: #508 |
| `GET /api/games/:id`                               | A finished game: moves, players, result, comments                                |
| `POST /api/games`                                  | Save a finished local or computer game (unrated)                                 |
| `GET /api/leaderboard?cadence=&scope=`             | Leaderboard, `scope` = all, friends or week                                      |
| `POST /api/friends/:pseudo`, `DELETE …`            | Add or remove a friend                                                           |
| `POST /api/invitations`                            | Create a game by link, returns its code                                          |

`POST /api/games` takes the moves, never the result: the Worker plays them again with `@chess/rules`
and finds the result itself. A draw by agreement and a resignation, which no move shows, are taken
as the browser says them. A long game takes over 100 ms of CPU, more than the 10 ms of a request on
the Workers Free plan, so the `GameReferee` Durable Object plays it. That object keeps nothing.

## Security

- Every move, clock and result of an online game is decided by the `GameRoom`; the browser's
  copy of the rules only draws the legal moves.
- Comments are never sent to the players' sockets. Comments and quick messages are rate limited
  per socket (one comment every 2 seconds), and a comment is plain text, never HTML.
- A rated game offers the fixed quick messages only, as the mockup says.
- The session is an `HttpOnly`, `Secure`, `SameSite=Lax` cookie. The WebSocket upgrade checks it
  and the `Origin` header.
- The CSP keeps its current rules and opens only what the redesign needs
  ([0018](../decisions/0018-self-host-the-fonts-and-extend-the-csp.md)).
