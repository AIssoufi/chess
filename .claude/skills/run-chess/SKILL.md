---
name: run-chess
description: Installs, starts, signs in to, checks and stops the chess app (React app and Cloudflare Worker) on the local machine, with commands to paste. Use before running, building, testing or taking a screenshot of chess, before the first command in a new worktree or a cloud session, and when a local server, an account or a browser test fails.
---

# Run chess

Run every command from the root of the repository, and choose one `PORT` to set in every block: the
shell of an agent forgets it between two calls. Logs and screenshots go in `logs/`, which Git ignores.

## 1. Before the first start

- Node.js 26 (`.nvmrc`), or 24. Not 25: Vitest 5 does not support it.
- pnpm, in the version of `packageManager` of `package.json`. Without pnpm:
  `npm install --global "$(node -p 'require("./package.json").packageManager')"`.

```bash
pnpm install --frozen-lockfile
pnpm exec playwright install chromium    # silent when it is already there
test -e apps/server/.dev.vars || (umask 077; for name in BETTER_AUTH_SECRET RESEND_API_KEY; do
  printf '%s=%s\n' "$name" "$(openssl rand -hex 32)"; done > apps/server/.dev.vars)
pnpm --filter @chess/server db:migrate:local    # asks for a yes, in a terminal only
```

The last two are for the accounts. Git ignores `.dev.vars`, which the server reads when it starts:
`BETTER_AUTH_SECRET` signs the session cookies, and `RESEND_API_KEY` sends the e-mails. Made-up
values do on a local machine, where nothing needs the e-mails: never copy those of production.

## 2. Start

| What you need                                           | Command                                                                         | Default port |
| ------------------------------------------------------- | ------------------------------------------------------------------------------- | ------------ |
| The site: the app, the Worker and its API (the default) | `pnpm --filter @chess/server dev`                                               | 5173         |
| The app alone, without API nor accounts                 | `pnpm start`                                                                    | 5173         |
| The production build, with the headers of `_headers`    | `pnpm --filter @chess/server build`, then `pnpm --filter @chess/server preview` | 4173         |

Add `--port <port> --strictPort` to choose a port of your own, since another session may hold the
default one: without `--strictPort`, Vite takes the next free port and prints it. In a Worktrunk
worktree, `wt step eval '{{ branch | hash_port }}'` prints the port of the branch.

Start in the background and wait. It is ready when this prints `Local: http://localhost:<port>/`;
otherwise `logs/server.log` says why (section 6):

```bash
PORT=5180
mkdir -p -m 700 logs    # private: it will hold a password and a session
pnpm --filter @chess/server dev --port "$PORT" --strictPort > logs/server.log 2>&1 &
for i in $(seq 60); do sleep 1; grep -aE 'Local:|Error' logs/server.log && break; done
```

The page is an empty shell until its scripts run, so look at it in a browser, not with `curl`:

```bash
PORT=5180
pnpm exec playwright screenshot --wait-for-timeout 1500 "http://localhost:$PORT/" logs/home.png
```

The home shows « Jouez aux échecs. » beside a board. `preview` shows a change after a new build only.

## 3. Sign in

With the site started, not the app alone, create a test account. The sign-up signs in at once:

```bash
PORT=5180
URL="http://localhost:$PORT"
test -e logs/account.json || printf '{"pseudo":"%s","email":"%s","password":"%s"}' \
  testeur testeur@example.com "$(openssl rand -hex 8)a1" > logs/account.json
curl -s -c logs/cookies.txt -H "Origin: $URL" -H 'Content-Type: application/json' \
  -d @logs/account.json -o logs/sign-up.json -w '%{http_code}\n' "$URL/api/auth/sign-up/email"
curl -s -b logs/cookies.txt "$URL/api/me"    # the account in JSON, or UNAUTHORIZED when signed out
```

- The first request prints 200, or an error that `logs/sign-up.json` explains. To sign in again
  later, send the same one to `/api/auth/sign-in/email`.
- Pseudo: 3 to 20 letters without accent, digits, `_` or `-`, not taken yet. Password: 10 to 128
  characters, with a letter and a digit. Keep an address of `example.com`, which reaches nobody.
- In a browser: sign in on `/connexion`, sign up on `/connexion?onglet=inscription`.

A screenshot of the home signed in with that account. It shows the pseudo at the top right, and a
banner that asks to confirm the e-mail address:

```bash
PORT=5180 node --input-type=module <<'JS'
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
const site = `http://localhost:${process.env.PORT}`;
const { pseudo, email, password } = JSON.parse(readFileSync('logs/account.json', 'utf8'));
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${site}/connexion`);
// The page holds the sign-up form too, hidden, with the same labels
await page.getByLabel('Adresse e-mail').first().fill(email);
await page.getByLabel('Mot de passe', { exact: true }).first().fill(password);
await page.locator('form').first().getByRole('button', { name: 'Se connecter' }).click();
await page.locator('header').getByText(pseudo).first().waitFor({ timeout: 8000 });
await page.screenshot({ path: 'logs/signed-in.png' });
await browser.close();
JS
```

## 4. Check a change

Run locally only what the change touches:

```bash
pnpm exec eslint <files> && pnpm exec prettier --check <files>    # the changed files
pnpm test packages/rules/test/fen.test.js        # one test file
pnpm vitest related --run <files>                # the tests that import the changed files
pnpm test --project <web|server|rules|tooling>   # those of the project you touch
pnpm test:e2e e2e/home.spec.js --project=chromium    # the specs you add or change, alone
pnpm --filter @chess/server build                # only when the change can break the build
```

- The browser tests need no server: they build the site and serve it themselves, on a free port.
- The CI runs the full suites on every push: the coverage, the five Playwright projects, Node.js 24
  and every build belong to it. Never run locally `pnpm test:coverage`, `pnpm test:e2e` without a
  spec, the five Playwright projects nor the whole CI, so Firefox and WebKit need no install.
- On the shared server, a build or a browser test run goes through
  `~/.claude/skills/verify-and-merge/scripts/heavy.sh <command>`, in the background. A machine
  without that script, such as a cloud session, runs the command itself.
- Outside the CI, Vitest runs two workers at most (`vitest.workers.js`) and Playwright one.

## 5. Stop

Stop only the server that you started, by its port:

```bash
PORT=5180
kill $(lsof -ti "tcp:$PORT" -sTCP:LISTEN)    # without lsof: fuser -k -TERM "$PORT/tcp"
```

Its workerd stops with it, and pnpm logs that stop as a failure. The accounts stay in
`apps/server/.wrangler/state/`: to start again without any, delete that folder and
`logs/account.json`, then run `db:migrate:local` again.

## 6. Known failures

| Message or symptom                                                            | Cause                                                                                                 | Fix                                                                                                 |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `Port <port> is already in use`                                               | Another server holds the port                                                                         | Choose another port                                                                                 |
| `Found another Vite dev process for this project at <url> (PID <pid>)`        | A `dev` of this worktree already runs: Vite allows one, whatever the port                             | Use the one at that address, or stop it (section 5) when you started it                             |
| 503 `ACCOUNTS_UNAVAILABLE`                                                    | No `.dev.vars` when the server started, or no migration: the log then says `Database schema mismatch` | The commands of section 1, then start the server again                                              |
| 403 `MISSING_OR_NULL_ORIGIN`                                                  | A `POST` to `/api/auth/` without an `Origin` header                                                   | Add `-H "Origin: http://localhost:$PORT"`                                                           |
| 429 on a sign-in                                                              | More than 5 tries in 15 minutes, counted in the local database, so a restart keeps them               | `pnpm --filter @chess/server exec wrangler d1 execute DB --local --command 'DELETE FROM rateLimit'` |
| `Resend refused the e-mail with the status 401` in the log                    | The made-up `RESEND_API_KEY`                                                                          | None: the account works                                                                             |
| `/api/me` answers a page of HTML with a 200                                   | `pnpm start` serves the app without the Worker                                                        | Start `pnpm --filter @chess/server dev`                                                             |
| `Executable doesn't exist at …/ms-playwright/…`, every browser test fails     | The Chromium of this version of Playwright is not installed                                           | `pnpm exec playwright install chromium`                                                             |
| `Host system is missing dependencies to run browsers`                         | A bare Linux without the libraries of Chromium                                                        | `pnpm exec playwright install-deps chromium`, which needs root                                      |
| A style or a script works in `dev`, not in `preview` nor in the browser tests | `dev` sends no `_headers`, whose Content Security Policy forbids inline code                          | Move it to a file                                                                                   |
