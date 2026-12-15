-- The key that makes a pseudo unique whatever the case of all its letters, accented ones included:
-- `Élodie` and `élodie` are the same pseudo (decision of #425). The key is the pseudo in Unicode
-- lowercase. SQLite, and so D1, lowers and compares without case the ASCII letters only
-- (`lower('É')` is `É`, and `collate nocase` tells `É` from `é`), so the Worker computes the key
-- (`toPseudoKey` of `src/profile/utils.js`) and writes it with each pseudo.
--
-- A migration runs before the deploy of its code (README, « Worker settings »), and the previews
-- share their database: the code already deployed writes a profile without a key. So the column
-- stays nullable, a unique index lets any number of rows without a key, and `pseudo` keeps its
-- unique constraint of 0002, which still compares its ASCII letters without case.
--
-- The profiles written before fill their key with `lower`, which is the Unicode lowercase of every
-- pseudo without an accented capital; a pseudo kept with one, such as `Élodie`, keeps that capital
-- in its key until its player changes the pseudo.

alter table "profile" add column "pseudo_key" text;

update "profile" set "pseudo_key" = lower("pseudo");

create unique index "profile_pseudo_key" on "profile" ("pseudo_key");
