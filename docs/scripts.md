# Scripts

| Script               | Purpose                                                  |
| -------------------- | -------------------------------------------------------- |
| `pnpm start`         | Start the dev server of the app, with Fast Refresh       |
| `pnpm build`         | Build the app into `dist/`, for Cloudflare Pages         |
| `pnpm preview`       | Serve that build, with the headers of `_headers`         |
| `pnpm test`          | Run the unit tests of the app and of every package once  |
| `pnpm test:coverage` | Run them once with a coverage report, per package        |
| `pnpm test:e2e`      | Build the Worker and the app, then run the browser tests |
| `pnpm format`        | Format every file with Prettier                          |
| `pnpm format:check`  | Check the formatting without changing files              |
| `pnpm lint`          | Lint every JavaScript file with ESLint                   |

`pnpm --filter @chess/rules test` runs the tests of the rules alone.

The React app, `apps/web` (`@chess/web`), has its own scripts, run with
`pnpm --filter @chess/web <script>`; the root `start`, `build` and `preview` run its own:

| Script            | Purpose                                                                    |
| ----------------- | -------------------------------------------------------------------------- |
| `dev`             | Start its Vite dev server with Fast Refresh, on http://localhost:5173/     |
| `build`           | Build it into `apps/web/dist/`                                             |
| `preview`         | Serve that build on http://localhost:4173/, with the headers of `_headers` |
| `test`            | Run its tests once; `pnpm test` at the root runs them with the others, too |
| `design-system`   | Write its `tokens.css` and `bundle.css` again from `docs/design/`          |
| `pieces-font`     | Write the font of the chess pieces again from its package, with fontTools  |
| `engine-strength` | Measure the Elo of computer levels 1 to 4 by games between the levels      |

`engine-strength` plays levels 1 to 4 against each other and against levels 5 and 6, from each
opening of `scripts/engine/strength/constants.js` with each side, with the engine of the site under
Node.js and the settings of `src/engine/levels.js`, then prints the score of each pairing and the
Elo of each level, anchored on the `UCI_Elo` of levels 5 and 6 (ADR 0017). The full run takes about
an hour; `--openings <n>` plays the first openings only, `--levels` and `--anchors` take other
levels (`--levels 3,4 --anchors 5`), `--concurrency <n>` sets the games played at once (one per
processor but one by default), and `--output <file>` writes each game as a line of JSON. Run it
again after an update of the `stockfish` package or a change of `levels.js`, and copy the rounded
ratings to `src/game/levels/constants.js`.

The Worker, `apps/server` (`@chess/server`), serves the build of `apps/web` as its static assets:
the page of the app on each of its routes, and with a 404 on any other path, whose screen
« Page introuvable » the app shows. Its scripts, run with `pnpm --filter @chess/server <script>`,
build and run both together in workerd, the runtime of Cloudflare Workers, as in production; the
dev servers of the Worker and of the app both default to port 5173, and the second one started
takes the next free port, which Vite prints:

| Script              | Purpose                                                                        |
| ------------------- | ------------------------------------------------------------------------------ |
| `dev`               | Run the Worker and the app in workerd on port 5173, without `_headers`         |
| `build`             | Build the app into `apps/server/dist/client/` and the Worker beside it         |
| `preview`           | Serve that build in workerd on port 4173, with the headers of `_headers`       |
| `db:migrate:local`  | Apply the migrations of the accounts to the local database of `dev`, `preview` |
| `deploy:production` | Apply the new migrations to the database `chess`, then deploy that build       |
| `deploy:preview`    | Apply them to `chess-preview`, then deploy that build as the branch's preview  |
| `deploy`, `upload`  | Aliases of `deploy:production` and `deploy:preview`, until #412 drops them     |
| `test`              | Run the tests of the Worker once; the root `pnpm test` runs them with others   |

The build also writes `apps/web/.wrangler/deploy/config.json`, which Git ignores, beside the app
it builds; the deploy scripts name the generated `dist/chess/wrangler.json` instead, while
`wrangler d1 migrations apply`, run from `apps/server`, reads `wrangler.jsonc`. Workers Builds runs
`deploy:production` on `master` and `deploy:preview` on every other branch (see
[Worker settings](deployment.md#worker-settings)); [Accounts](accounts-setup.md) describes the database, the secrets
and the local setup.
