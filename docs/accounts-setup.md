# Set up the accounts

The accounts use these resources of the owner's Cloudflare account; `wrangler.jsonc` binds them,
its `previews` block for the Worker Previews:

| Resource                                  | Production                               | Worker Previews                           |
| ----------------------------------------- | ---------------------------------------- | ----------------------------------------- |
| D1 database, binding `DB`                 | `chess`                                  | `chess-preview`, shared by every preview  |
| Durable Object, binding `PASSWORD_HASHER` | Class `PasswordHasher`, migration `v1`   | The same class, in each preview           |
| Variable `EMAIL_FROM`                     | `Jeu d'échecs <noreply@mail.issoufi.fr>` | The same                                  |
| Secret `BETTER_AUTH_SECRET`               | `wrangler secret put`                    | `wrangler preview base-config secret put` |
| Secret `RESEND_API_KEY`                   | `wrangler secret put`                    | `wrangler preview base-config secret put` |

`BETTER_AUTH_SECRET` signs the cookies and the links of the e-mails: 32 random bytes or more
(`openssl rand -base64 32`), one for production and another for the previews; changing it signs
every player out. `RESEND_API_KEY` is a key of the owner's Resend account, allowed to send only,
from `mail.issoufi.fr`, the domain verified there. Run the commands in `apps/server` with an
API token of the account; no secret is ever written in the repository. Without one of them, the
routes of the accounts answer 503 `ACCOUNTS_UNAVAILABLE`, and the rest of the site works.

A preview takes the secrets of the base config when it is created, and keeps none that were set
later, even through a new deployment: a preview created before the secrets answers 503 until it is
deleted (`wrangler preview delete --name <branch>`) and created again by the next push of its
branch (`git push origin --delete <branch>`, then push it again).

`apps/server/migrations/` holds the numbered SQL migrations of the database: the tables of Better
Auth, which its CLI generated (`pnpm dlx auth@1.7.30 generate`), then `profile`, the pseudo of each
player, and `pseudo_key`, the pseudo in lowercase, unique so that `Élodie` and `élodie` are the
same pseudo; the Worker computes that key, since SQLite lowers the ASCII letters only.
`deploy:production` applies the new ones to `chess` with `wrangler d1 migrations apply DB
--remote`, then deploys; `deploy:preview` applies them to `chess-preview` with `--preview`, then
runs `wrangler preview`. Wrangler records each applied migration in the table `d1_migrations` and
skips it at the next run, so the scripts can run again without change, and a migration that fails
stops the deploy before the new code goes live. Never change an applied migration: add the next
one, compatible with the code already deployed, since a migration runs before its deploy.
`test/auth/schema.test.js` fails when Better Auth needs a table or a column that the migrations
lack, after an update of the package.

Each branch gets its preview at `https://<branch>-chess.issoufi-adam1.workers.dev`. The branch
`accounts` is the fixed alias where the accounts are tried end to end, at
https://accounts-chess.issoufi-adam1.workers.dev: push the commit to try there
(`git push --force origin HEAD:accounts`).

On the local machine, `pnpm --filter @chess/server db:migrate:local` creates the database of `dev`
and `preview` in `apps/server/.wrangler/state/`, and `apps/server/.dev.vars`, which Git ignores,
gives them the secrets:

```sh
BETTER_AUTH_SECRET=<openssl rand -base64 32>
RESEND_API_KEY=<a key of Resend, or any text: the e-mails then fail, and the log says so>
```
