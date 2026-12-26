# 0015. Keep accounts, games and ratings in D1, with an Elo per time control

- Date: 2026-12-07
- Status: Accepted

## Context

Accounts, finished games, ratings, rating history and friends outlive any single game, are read
by lists and filters (history by result, time control and mode; leaderboard by time control,
friends or week), and need joins. The mockup shows a rating per time control, a provisional
period ("3 parties sur 5 pour être classé"), a first rating chosen at sign-up from three levels,
and a rating chart over 30 days.

## Decision

Store them in one D1 database, bound to the Worker, with numbered SQL migrations in
`apps/server/migrations/`. Better Auth owns its tables; the game adds `profile`, `rating`,
`rating_history`, `game`, `game_comment` and `friendship`
([the architecture page](../architecture/data.md#data) lists their columns).

Ratings are Elo, one per time control (bullet, blitz, rapide, classique): K = 40 for the first 30
rated games of a time control, then 20; the first rating is 800, 1,200 or 1,500 from the level
chosen at sign-up; a player enters a leaderboard after 5 rated games. The computation is a pure
function, tested in Node.js.

## Alternatives considered

- **Glicko-2**: more accurate for players who play rarely, but its rating deviation is harder to
  explain on the profile, and the mockup shows a single number.
- **A hosted Postgres through Hyperdrive**: more SQL features than the game needs, and a second
  provider to pay and secure.
- **The SQLite of each Durable Object only**: fine for one game, but the history and the
  leaderboard read across all games and players.

## Consequences

- The `GameRoom` writes a finished game and its rating changes in one D1 batch, so a rating never
  changes without its game.
- Local and computer games of a signed-in player are saved unrated, so that the history and the
  statistics ("Ordinateur, niveau battu") include them. They belong to one account and hold their
  moves in UCI, without a PGN nor the columns of a game between two players (#496).
