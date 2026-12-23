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

The Worker serves the built assets first, with `not_found_handling: "single-page-application"`
so that a reload of `/salon` returns the app, and `run_worker_first: ["/api/*", "/ws/*"]` so
that these paths always reach the code. Requests to `/api/auth/*` go to Better Auth
([0016](../decisions/0016-authenticate-with-better-auth.md)), the rest of `/api/*` to small REST
handlers, and `/ws/lobby` and `/ws/game/:id` are upgraded to WebSockets and handed to the
Durable Object that owns them. The Worker checks the session cookie before the hand-over and
passes the user (or the guest pseudo) to the object.

## REST endpoints

| Method and path                                         | Use                                              |
| ------------------------------------------------------- | ------------------------------------------------ |
| `GET /api/me`                                           | Session user, pseudo, ratings, settings          |
| `PATCH /api/me`                                         | Pseudo, settings (theme, board colors, sounds…)  |
| `GET /api/players/:pseudo`                              | Public profile                                   |
| `GET /api/players/:pseudo/rating-history?cadence=`      | Points of the rating chart                       |
| `GET /api/games?player=&result=&cadence=&mode=&cursor=` | History, 10 per page                             |
| `GET /api/games/:id`                                    | A finished game: PGN, players, result, comments  |
| `POST /api/games`                                       | Save a finished local or computer game (unrated) |
| `GET /api/leaderboard?cadence=&scope=`                  | Leaderboard, `scope` = all, friends or week      |
| `POST /api/friends/:pseudo`, `DELETE …`                 | Add or remove a friend                           |
| `POST /api/invitations`                                 | Create a game by link, returns its code          |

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
