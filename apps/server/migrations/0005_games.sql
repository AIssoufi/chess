-- The finished games that a player finds again on every device (docs/architecture/data.md): the
-- games on one screen and those against the computer that end while the player is signed in. It
-- holds what `/confidentialite` lists, and nothing more. `src/games/` reads and writes it.
--
-- The browser that plays a game makes its id, so the key is the id within its account: a game sent
-- twice keeps one row, and the id of a game of another account tells nothing about that game.
--
-- `moves` holds the moves in UCI, with a space between two. `result` is the color that won, or
-- `draw`. The level of the computer and the color of the player come with a game against the
-- computer; in a game on one screen, the player holds both colors and has none.
--
-- The migration only adds a table: the code already deployed keeps running on this schema.

create table "game" (
  "user_id" text not null references "user" ("id") on delete cascade,
  "id" text not null,
  "mode" text not null,
  "moves" text not null check ("moves" <> ''),
  "result" text not null check ("result" in ('white', 'black', 'draw')),
  "end_reason" text not null,
  "ended_at" text not null,
  "computer_level" integer check ("computer_level" between 1 and 8),
  "player_color" text check ("player_color" in ('white', 'black')),
  primary key ("user_id", "id"),
  check ("mode" <> 'computer' or ("computer_level" is not null and "player_color" is not null))
);

-- The history of an account, the last game to end first.
create index "game_user_id_ended_at" on "game" ("user_id", "ended_at" desc, "id" desc);
