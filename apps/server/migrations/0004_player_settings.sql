-- The settings that a player finds again on every device (docs/architecture/data.md): the theme and
-- the switches of `/parametres`, as one JSON object that holds the settings the account keeps. An
-- account without a row keeps none yet. `src/settings/` reads and writes it.
--
-- They have a table of their own since an account may have no row in `profile`, whose pseudo is
-- required. The column `settings` of `profile` (0002) stays, unused: the code already deployed
-- keeps running on this schema, which only adds a table.

create table "player_settings" (
  "user_id" text not null primary key references "user" ("id") on delete cascade,
  "settings" text not null check (json_valid("settings") and json_type("settings") = 'object')
);
