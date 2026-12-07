# 0016. Authenticate with Better Auth

- Date: 2026-12-07
- Status: Accepted

## Context

The mockup offers sign-in with Google, with GitHub, or with an e-mail and a password, with an
e-mail to confirm, a forgotten password, the choice of a pseudo after a first social sign-in,
linked accounts in the settings, sign-out and account deletion. Writing sessions, password
hashing and OAuth flows by hand is where security bugs come from.

## Decision

Use Better Auth (1.7 at the time of writing) in the Worker, under `/api/auth/*`:

- the D1 binding is passed as its `database`: its built-in Kysely adapter recognizes D1 and needs
  no ORM. D1 has no interactive transactions, so writes that must go together use `batch()`;
- the SQL of its tables is produced by its CLI, the `auth` package (`npx auth generate`), and
  committed as a numbered D1 migration; each upgrade of Better Auth regenerates it and adds a
  migration for the difference, reviewed by hand;
- its rate limit is stored in the database, since a Worker keeps nothing in memory between
  requests;

- Google and GitHub as social providers, and e-mail and password with e-mail verification;
- the session in an `HttpOnly`, `Secure`, `SameSite=Lax` cookie, which the WebSocket upgrade
  checks too;
- the pseudo, the settings and the ratings in the game's own tables, keyed by the Better Auth
  user id.

Guests need no account to play locally, against the computer, by invitation link as the invited
side, or to spectate; a spectator who comments gets a guest pseudo in a signed cookie.

## Alternatives considered

- **Hand-written OAuth and sessions** on Web Crypto: no dependency, but every flow of the mockup
  to write and secure. The small libraries often used for it, Arctic and Oslo, are now
  deprecated on npm.
- **Drizzle as an adapter**: typed queries, but an ORM for a handful of tables that plain SQL
  migrations describe well.
- **A hosted service** (Clerk, Auth0, Cloudflare Access): quick to start, but a third party
  between the players and the game, its own screens or SDK, and a cost that grows with players.

## Consequences

- The confirmation and reset e-mails go through Resend, on its free plan (100 a day, 3,000 a
  month), called with `fetch` from the Worker, the API key kept as a Worker secret. Cloudflare
  Email Sending was set aside: it is in beta and needs the Workers Paid plan.
- The old `@better-auth/cli` package is deprecated and stuck at 1.4.21: scripts call `auth`.
- The Google and GitHub OAuth applications need the production and the preview callback URLs.
