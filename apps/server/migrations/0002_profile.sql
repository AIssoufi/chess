-- The profile of a player (docs/architecture.md, « Data »): the pseudo that the other players see,
-- unique whatever the case of its ASCII letters, and the settings, which a later step fills. One
-- row per account, written at sign-up and deleted with the account. `src/profile/` reads and writes
-- it.

create table "profile" (
  "user_id" text not null primary key references "user" ("id") on delete cascade,
  "pseudo" text not null unique collate nocase,
  "settings" text not null default '{}' check (json_valid("settings")),
  "created_at" text not null
);
