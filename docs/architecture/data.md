# Data and ratings

## Data

D1 holds everything that outlives a game
([0015](../decisions/0015-keep-accounts-games-and-ratings-in-d1.md)). Better Auth owns its tables
(`user`, `session`, `account`, `verification`); the game adds:

| Table             | Columns                                                                                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `profile`         | `user_id`, `pseudo` (unique whatever the case of its letters, through `pseudo_key`), `settings` (unused, #499), `created_at`                                                                                                                 |
| `player_settings` | `user_id`, `settings` (JSON): the settings that the account keeps                                                                                                                                                                            |
| `rating`          | `user_id`, `cadence`, `elo`, `games`, `wins`, `draws`, `losses`, `best_streak`, `peak`                                                                                                                                                       |
| `rating_history`  | `user_id`, `cadence`, `game_id`, `elo_after`, `played_at`                                                                                                                                                                                    |
| `game`            | `id`, `mode` (online, computer, local), `white_id`, `black_id`, `computer_level`, `cadence`, `rated`, `result`, `end_reason`, `pgn`, `ply_count`, `white_elo`, `black_elo`, `white_delta`, `black_delta`, `started_at`, `ended_at`, `public` |
| `game_comment`    | `game_id`, `author` (pseudo, guest or not), `ply`, `text`, `created_at`                                                                                                                                                                      |
| `friendship`      | `user_id`, `friend_id`, `created_at`                                                                                                                                                                                                         |

- Cadences: `bullet` (1+0), `blitz` (3+2), `rapide` (10+0), `classique` (30+0). Local and
  computer games have `cadence` `sans-limite` unless the players set a clock.
- Moves are stored as UCI; the PGN, in standard English SAN, is built at the end of the game.
  The French SAN of the move lists is computed for display only.
- Guests who comment have a pseudo (`invité_482`) in a signed cookie, not a row.

## Ratings

Elo per cadence, in `apps/server/src/ratings/`, as pure functions:

- expected score `1 / (1 + 10^((opponent - player) / 400))`;
- K = 40 for the first 30 rated games of the cadence, then 20;
- the first rating of a cadence comes from the level chosen at sign-up: 800, 1,200 or 1,500;
- a player shows in the leaderboard of a cadence after 5 rated games ("3 parties sur 5 pour être
  classé");
- a game cancelled after a disconnection, and every local or computer game, is unrated.
