# Data and ratings

## Data

D1 holds everything that outlives a game
([0015](../decisions/0015-keep-accounts-games-and-ratings-in-d1.md)). Better Auth owns its tables
(`user`, `session`, `account`, `verification`); the game adds:

| Table             | Columns                                                                                                                                                                                              |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profile`         | `user_id`, `pseudo` (unique whatever the case of its letters, through `pseudo_key`), `settings` (unused, #499), `created_at`                                                                         |
| `player_settings` | `user_id`, `settings` (JSON): the settings that the account keeps                                                                                                                                    |
| `rating`          | `user_id`, `cadence`, `elo`, `games`, `wins`, `draws`, `losses`, `best_streak`, `peak`                                                                                                               |
| `rating_history`  | `user_id`, `cadence`, `game_id`, `elo_after`, `played_at`                                                                                                                                            |
| `game`            | `user_id`, `id` (made by the browser, unique within the account), `mode` (local, computer), `moves` (UCI), `result` (white, black, draw), `end_reason`, `ended_at`, `computer_level`, `player_color` |
| `game_comment`    | `game_id`, `author` (pseudo, guest or not), `ply`, `text`, `created_at`                                                                                                                              |
| `friendship`      | `user_id`, `friend_id`, `created_at`                                                                                                                                                                 |

- `game` holds the finished games of one account, on one screen or against the computer (#496): one
  owner, no opponent, no clock. The privacy policy lists what it keeps, so no column waits there for
  later. Online play adds what a game between two accounts needs: the other player, `cadence`,
  `rated`, the Elo of each side and its change, `started_at`, `public`.
- Cadences: `bullet` (1+0), `blitz` (3+2), `rapide` (10+0), `classique` (30+0). A local or computer
  game has none.
- Moves are stored as UCI, the only record of a game: its PGN, in standard English SAN, and the
  French SAN of the move lists are computed from them when a screen needs them.
- Guests who comment have a pseudo (`invité_482`) in a signed cookie, not a row.

## Ratings

Elo per cadence, in `apps/server/src/ratings/`, as pure functions:

- expected score `1 / (1 + 10^((opponent - player) / 400))`;
- K = 40 for the first 30 rated games of the cadence, then 20;
- the first rating of a cadence comes from the level chosen at sign-up: 800, 1,200 or 1,500;
- a player shows in the leaderboard of a cadence after 5 rated games ("3 parties sur 5 pour être
  classé");
- a game cancelled after a disconnection, and every local or computer game, is unrated.
