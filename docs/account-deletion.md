# Delete an account on request

The privacy policy (`/confidentialite`) tells a player to write to contact@issoufi.fr to have their
account and data deleted: the site has no button for it yet. This page is for whoever handles that
request.

**No real deletion is done without the agreement of the owner, given for that very request.** A
deletion cannot be undone for one account alone. Answer within one month, the limit of the GDPR
(article 12).

## 1. Check who asks

The address of a sender can be forged, so an e-mail that comes from the address of the account
proves nothing alone.

1. The request must name the address of the account. From another address, ask the player to write
   from that one. Never say whether an account exists for an address.
2. Write a new e-mail to the address of the account, not a reply, since `Reply-To` can be forged
   too, with a random code (`openssl rand -hex 4`) and the first text of [section 6](#6-answer).
3. Go on only once that code comes back. Never ask for a password or an identity document.
4. Ask the owner for their agreement.

A player who lost access to the address cannot prove that they hold it: ask the owner.

## 2. What the database holds

Every table of the D1 database `chess` (`apps/server/migrations/`):

| Table             | Data of the account                                                                 | Found by                |
| ----------------- | ----------------------------------------------------------------------------------- | ----------------------- |
| `session`         | One row per sign-in: its token and its dates                                        | `userId`                |
| `verification`    | The code of a link « Mot de passe oublié », even an expired one                     | `value`, the id         |
| `account`         | The hash of the password                                                            | `userId`                |
| `profile`         | The pseudo, its key; its column `settings` stays empty                              | `user_id`               |
| `player_settings` | The settings, the theme included                                                    | `user_id`               |
| `game`            | The finished games: moves, mode, result, ending, date, level of the computer, color | `user_id`               |
| `user`            | The e-mail address, its confirmation, the dates                                     | `email`, then `id`      |
| `rateLimit`       | A keyed hash of an IP address, which names no account                               | Nothing: gone in 30 min |
| `d1_migrations`   | Nothing: the migrations applied                                                     |                         |

`session`, `account`, `profile`, `player_settings` and `game` also go with their `user` (`on delete
cascade`, which D1 always enforces); `verification` does not, since it has no foreign key. The
commands name every table, so that they depend on no cascade. The sessions go first and the user
last: if a step fails, the account can still be found by its address. The Durable Objects
`PasswordHasher` and `GameReferee` keep nothing.

When a migration adds a table or a column about a player, add it here.

## 3. Find the account

Run every command in `apps/server`. They need an API token of the owner's Cloudflare account that
may edit D1. `--remote` is the production database; `--local` is the one of `pnpm dev`, to rehearse.

Replace `<EMAIL>` with the address in lowercase, as Better Auth keeps it, and double any `'` in it.

```sh
pnpm exec wrangler d1 execute chess --remote --command "SELECT id, email, emailVerified, createdAt FROM user WHERE email = '<EMAIL>'"
```

It must give exactly one row. No row: there is no account, stop. Note its `id`, the `<USER_ID>` of
the next commands: letters and digits only.

## 4. Delete

Count the rows first, and keep the output:

```sh
pnpm exec wrangler d1 execute chess --remote --command "SELECT (SELECT count(*) FROM session WHERE userId = '<USER_ID>') AS sessions, (SELECT count(*) FROM verification WHERE value = '<USER_ID>' OR instr(identifier, '<USER_ID>') > 0) AS verifications, (SELECT count(*) FROM account WHERE userId = '<USER_ID>') AS accounts, (SELECT count(*) FROM profile WHERE user_id = '<USER_ID>') AS profiles, (SELECT count(*) FROM player_settings WHERE user_id = '<USER_ID>') AS player_settings, (SELECT count(*) FROM game WHERE user_id = '<USER_ID>') AS games, (SELECT count(*) FROM user WHERE id = '<USER_ID>') AS users, (SELECT count(*) FROM user) AS all_users"
```

Then delete, in this order:

```sh
pnpm exec wrangler d1 execute chess --remote --command "DELETE FROM session WHERE userId = '<USER_ID>'; DELETE FROM verification WHERE value = '<USER_ID>' OR instr(identifier, '<USER_ID>') > 0; DELETE FROM account WHERE userId = '<USER_ID>'; DELETE FROM profile WHERE user_id = '<USER_ID>'; DELETE FROM player_settings WHERE user_id = '<USER_ID>'; DELETE FROM game WHERE user_id = '<USER_ID>'; DELETE FROM user WHERE id = '<USER_ID>'"
```

It can run again without harm.

## 5. Check that nothing is left

1. Run the count of section 4 again: 0 everywhere, and `all_users` one less than before, unless
   another player signed up meanwhile.
2. Run the search of section 3 again: no row.

The player is signed out of every device, can no longer sign in, and their pseudo is free again.

The previews have their own database, `chess-preview`, for tests. When the player may have used a
preview, do sections 3 to 5 there too: the same commands, still with `chess`, with `--preview` after
`--remote`.

### What remains elsewhere

| Where                             | What                                                                                                                                   | How long                                                                                                                                                            |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backups of D1 (Time Travel)       | The rows deleted                                                                                                                       | [7 days](https://developers.cloudflare.com/d1/reference/time-travel/) on the Workers Free plan, 30 on the paid one; always on, no documented way to purge it        |
| Resend                            | The address and the e-mails of the account                                                                                             | [30 days, then 7 in its backups](https://resend.com/security/gdpr); sooner only through a request of erasure to its support, from the address of the Resend account |
| The mailbox of contact@issoufi.fr | The request and the answers                                                                                                            | Until the owner deletes them                                                                                                                                        |
| The browsers of the player        | The last game of each mode, finished or not, the settings, and the changes that wait for the account, with its id (`ec-settings-sync`) | Until the player clears the data of the site                                                                                                                        |

Restoring the database to a time before the deletion brings the account back: after any restore,
do again every deletion of the last 7 days. If the plan changes, change that figure here and in the
privacy policy.

## 6. Answer

To check the address (section 1):

> Bonjour,
>
> Nous avons reçu une demande de suppression du compte lié à cette adresse sur chess.issoufi.fr. Si
> elle vient de vous, répondez à cet e-mail en recopiant ce code : `<CODE>`. La suppression est
> définitive. Sinon, ignorez ce message : rien ne sera supprimé.

Once section 5 has passed:

> Bonjour,
>
> Votre compte sur chess.issoufi.fr et ses données sont supprimés de notre base de données. Ils
> disparaissent de ses sauvegardes au bout de 7 jours. Les e-mails que le site vous a envoyés sont
> effacés par notre prestataire, Resend, 30 jours après leur envoi, puis de ses sauvegardes 7 jours
> plus tard. La dernière partie et les réglages enregistrés dans votre navigateur y restent jusqu’à
> ce que vous effaciez les données du site.
>
> Vous pouvez adresser une réclamation à la CNIL (cnil.fr).

## Rehearse on a local database

`pnpm --filter @chess/server db:migrate:local`, then `pnpm dev` with the `.dev.vars` of
[Set up the accounts](accounts-setup.md), create two accounts, finish a game with each, and run
sections 3 to 5 with `--local` in place of `--remote`: the first account is gone from every table
and gets a 401 at its next sign-in, the second one is untouched.
