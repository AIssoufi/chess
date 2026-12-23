# Accounts

The Worker answers the API of the accounts (ADR 0016) under `/api/`, before the static assets
(`run_worker_first` of `wrangler.jsonc`), in JSON and with `Cache-Control: no-store`. The app
signs players up and in on `/connexion` (#439), whose `?onglet=inscription` opens the sign-up.

| Route                                    | Answer                                                          |
| ---------------------------------------- | --------------------------------------------------------------- |
| `POST /api/auth/sign-up/email`           | Creates the account (`pseudo`, `email`, `password`), signs in   |
| `GET /api/auth/verify-email?token=`      | The link of the confirmation e-mail: confirms, then goes to `/` |
| `POST /api/auth/send-verification-email` | Sends the confirmation e-mail again, once a minute              |
| `POST /api/auth/sign-in/email`           | Signs in (`email`, `password`): 5 tries per IP in 15 minutes    |
| `POST /api/auth/sign-out`                | Ends the session                                                |
| `POST /api/auth/request-password-reset`  | Sends the reset e-mail (`email`, `redirectTo`), once a minute   |
| `POST /api/auth/reset-password`          | Sets the new password (`newPassword`, `token`), ends sessions   |
| `GET /api/me`                            | The account of the session, with its pseudo; 401 without one    |
| `PATCH /api/me`                          | Changes the pseudo (`{ "pseudo": "…" }`): 400, or 409 if taken  |

[Better Auth](https://www.better-auth.com) answers `/api/auth/*`; its other routes stay open, as
`get-session`. The rules come from the mockup: a pseudo of 3 to 20 Latin letters, digits, `_` or
`-`, unique whatever its case; a password of 10 to 128 characters with a letter and a digit; a
reset link valid for 1 hour, a confirmation link for 24 hours. The session cookie,
`__Secure-better-auth.session_token`, is `HttpOnly`, `Secure` and `SameSite=Lax`, for 7 days.
The passwords are hashed with scrypt in the `PasswordHasher` Durable Object, whose requests may
spend more CPU than the 10 ms that the Workers Free plan gives the Worker (#413). The database
keeps neither the IP address nor the browser of a session nor a photo: `0001_better_auth.sql`
forbids them and the hooks of `src/auth/hooks.js` clear them (#416). The rate limit keeps an HMAC
of each IP address, keyed with `BETTER_AUTH_SECRET`, and deletes it once its window has passed:
at the next request, and every 15 minutes through the Cron Trigger of `wrangler.jsonc`, so that
it stays half an hour at most, as the privacy page says (#423). The Workers Free plan allows 5
Cron Triggers per account; the Worker Previews get none and delete at each request only.

In the app, `apps/web/src/account/` calls these routes and keeps the session with TanStack Query,
which reads `GET /api/me`. The cookie is `HttpOnly`, so the app keeps a hint of a session in
`localStorage` (`ec-signed-in`, no personal data): a visitor without it never calls `/api/me`,
and a 401 clears it. The links of the e-mails come back to the app: the confirmation one to
`/?adresse=confirmee`, which signs the player in and welcomes them, with `&error=` when it has
expired; the reset one, through `/api/auth/reset-password/<token>`, to `/connexion?token=`, which
opens « Choisir un nouveau mot de passe », or `/connexion?error=INVALID_TOKEN`. The browser tests
answer the API in place of the Worker (`e2e/helpers/account/`), with successes only, since the
fixtures fail on the console error of any 4xx or 5xx answer: the component tests cover the errors.
They also open the links of the e-mails with the service worker in control, which the Worker of the
tests, without a secret, answers with 503: the fixtures leave out such an answer of the API opened
as a page, which is no page of the app.
