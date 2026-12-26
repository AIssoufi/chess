# Accounts

The Worker answers the API of the accounts (ADR 0016) under `/api/`, before the static assets
(`run_worker_first` of `wrangler.jsonc`), in JSON and with `Cache-Control: no-store`. Players sign
in on `/connexion`, whose `?onglet=inscription` opens the sign-up.

[Set up the accounts](accounts-setup.md) gives the database, the secrets and the migrations.

## The routes

| Route                                    | Answer                                                               |
| ---------------------------------------- | -------------------------------------------------------------------- |
| `POST /api/auth/sign-up/email`           | Creates the account (`pseudo`, `email`, `password`), signs in        |
| `GET /api/auth/verify-email?token=`      | The link of the confirmation e-mail: confirms, then goes to `/`      |
| `POST /api/auth/send-verification-email` | Sends the confirmation e-mail again, once a minute                   |
| `POST /api/auth/sign-in/email`           | Signs in (`email`, `password`): 5 tries per IP in 15 minutes         |
| `POST /api/auth/sign-out`                | Ends the session                                                     |
| `POST /api/auth/request-password-reset`  | Sends the reset e-mail (`email`, `redirectTo`), once a minute        |
| `POST /api/auth/reset-password`          | Sets the new password (`newPassword`, `token`), ends sessions        |
| `GET /api/me`                            | The account of the session, pseudo and settings; 401 without         |
| `PATCH /api/me`                          | Changes the pseudo or the settings: 400, 409 for a conflict          |
| `POST /api/games`                        | Keeps a finished game (see below): 400, 401, 409 for another account |
| `GET /api/games?cursor=`                 | The finished games, 10 at a time, the last to end first; 401 without |

[Better Auth](https://www.better-auth.com) answers `/api/auth/*`; its other routes stay open, as
`get-session`.

## The rules

They come from the mockup:

- **Pseudo**: 3 to 20 Latin letters, digits, `_` or `-`, unique whatever its case.
- **Password**: 10 to 128 characters, with a letter and a digit.
- **Links of the e-mails**: valid for 1 hour for a reset, 24 hours for a confirmation.
- **Session**: 7 days, in the cookie `__Secure-better-auth.session_token`, `HttpOnly`, `Secure` and
  `SameSite=Lax`.

## The settings

The account keeps the theme and the switches of `/parametres` (`theme`, `showsCoordinates`,
`showsLegalMoves`, `autoQueen`, `flipsBoardInLocalGame`, `reducesMotion`), so that a player finds
them again on every device (#499). They have a table of their own, `player_settings`, whose row
holds only the settings that the account has received.

- **The API**: `settings` of `GET /api/me` gives what the account keeps, `{}` when it keeps none.
  `PATCH /api/me` takes `settings`, the changes, which replace the kept values one by one, and
  `initialSettings`, which fills only those that the account does not keep. An unknown setting or a
  bad value gets a 400 `INVALID_SETTINGS`, and nothing changes. The app also sends `accountId`, the
  account that the changes are for: when the session is the one of another account, the answer is a
  409 `OTHER_ACCOUNT`, and nothing changes.
- **On a sign-in or an opening**, the settings of the account replace those of the device, then the
  device gives the account those that it does not keep yet: all of them, for a new account. An open
  page does not follow another device.
- **A change** applies at once and stays in `localStorage` (`ec-settings-sync`, with the id of the
  account) until the account has received it. It is sent again when the network or the page comes
  back and at the next opening, and wins over the older value of the account. For one setting
  changed on two devices, the change that reaches the account last wins. While the app could not
  read the account, it reads it again when the network or the page comes back, after a change, and
  up to five times after a failure (1, 2, 4, 8 then 16 seconds), then sends what waits.
- **A sign-out** first sends the account the changes that wait, for 2 seconds at most. The device
  then keeps the settings it shows and forgets the account with the changes that it could not send.
  After a session that expired or a new password, those changes wait for the next sign-in to the
  same account: the changes of a new session are kept apart from them until the API says whose
  session it is. A change made while signed out never reaches an account.
- **Between two sessions**: only the tab where a session starts or ends writes `ec-settings-sync`;
  the others only stop their requests. An answer that comes after its session ended is ignored.
- **Reduced motion asked by the system** is not a choice of the player, so it stays on the device
  (#339).
- **A kept value that the app cannot read** gives the default of that setting alone.

`apps/server/src/settings/` reads and writes them; `apps/web/src/account/settings-sync/` keeps the
device and the account the same.

A new setting needs its values in `SETTING_VALUES` of the Worker.

## The finished games

A game on one screen or against the computer that ends while the player is signed in goes to the
account (#496), and « Historique des parties » (`/profil/historique`) lists it on every device.

- **The request** holds the id of the game, its mode, its moves in UCI, how it ended when the moves
  do not tell (`resignation`, `agreement`), the level and the color against the computer, and
  `accountId`, the account that the page read before the end. The Worker takes no date nor result: it
  writes the time of the request and plays the moves again (`src/games/domain/judgeGame.js`).
- **Refused with a 400**: an illegal move, a game not over, more than 1,000 half-moves, a level
  outside 1 to 8.
- **Refused with a 409** `OTHER_ACCOUNT`: another account signed in meanwhile, in another tab. The
  game stays out of an account whose player did not play it.
- **One row a game**: the browser gives each game an id at its start and keeps it with the saved
  game, so that a second request, or a reload of the final position, changes nothing.
- **Not kept**: a game that ended signed out or before this function, and one whose request failed,
  until #497.

## Passwords and personal data

- The `PasswordHasher` Durable Object hashes the passwords with scrypt: its requests may spend more
  CPU than the 10 ms that the Workers Free plan gives the Worker (#413). `GameReferee` plays the
  finished games again for the same reason. Neither keeps anything.
- The database keeps neither the IP address nor the browser of a session, nor a photo:
  `0001_better_auth.sql` forbids them and the hooks of `src/auth/hooks.js` clear them (#416).
- The rate limit keeps an HMAC of each IP address, keyed with `BETTER_AUTH_SECRET`. It is deleted
  once its window has passed, at the next request and every 15 minutes through the Cron Trigger of
  `wrangler.jsonc`: it stays half an hour at most, as the privacy page says (#423).
- The Workers Free plan allows 5 Cron Triggers per account. The Worker Previews get none, and delete
  at each request only.
- A player asks by e-mail to have an account deleted, as the privacy page says: follow
  [Delete an account](account-deletion.md). A migration that adds a table or a column about a player
  also updates that page and the privacy policy.

## In the app

`apps/web/src/account/` calls these routes and keeps the session with TanStack Query, which reads
`GET /api/me`.

The cookie is `HttpOnly`, so the app keeps a hint of a session in `localStorage` (`ec-signed-in`, no
personal data): a visitor without it never calls `/api/me`, and a 401 clears it once a second
request has confirmed it, since the first may have left before a new sign-in.

An error that the API answers stays on screen during the next try, until the next answer, which
replaces it or puts it back in place so that a screen reader reads it again (#533). A new form or
button takes it from `useAnswerError`, and keys its alert with `answerId`; under a field, it goes in
the `serverError` of `TextField`, never in its `error`, which is for a mistake found before sending.

The links of the e-mails come back to the app:

| Link         | Comes back to                                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Confirmation | `/?adresse=confirmee`, which signs the player in and welcomes them, with `&error=` when it has expired                                                |
| Reset        | Through `/api/auth/reset-password/<token>`, `/connexion?token=`, which opens « Choisir un nouveau mot de passe », or `/connexion?error=INVALID_TOKEN` |

## In the browser tests

- `e2e/helpers/account/` answers the API in place of the Worker, with successes only: the fixtures
  fail on the console error of any 4xx or 5xx answer. The component tests cover the errors. A test
  of the layout after a refusal answers it itself, and names its path in `refusedApiPaths`.
- It keeps the finished games that a page sends, judged by the domain of the Worker (`judgeGame`),
  and gives them back page by page, as `/api/games` does.
- Two tests open the links of the e-mails with the service worker in control. The Worker of the
  tests has no secret and answers them with 503: the fixtures leave out an answer of the API opened
  as a page, which is no page of the app.
