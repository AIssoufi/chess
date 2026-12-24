# Scripts

## At the root

| Script               | Purpose                                                       |
| -------------------- | ------------------------------------------------------------- |
| `pnpm start`         | Start the dev server of the app, with Fast Refresh            |
| `pnpm build`         | Build the app into `dist/`, for Cloudflare Pages              |
| `pnpm preview`       | Serve that build, with the headers of `_headers`              |
| `pnpm test`          | Run the unit tests of the app and of every package once       |
| `pnpm test:coverage` | Run them once with a coverage report, per package, for the CI |
| `pnpm test:e2e`      | Build the Worker and the app, then run the browser tests      |
| `pnpm format`        | Format every file with Prettier                               |
| `pnpm format:check`  | Check the formatting without changing files                   |
| `pnpm lint`          | Lint every JavaScript file with ESLint                        |

`start`, `build` and `preview` run those of `apps/web`.

## The app: `pnpm --filter @chess/web <script>`

| Script            | Purpose                                                               |
| ----------------- | --------------------------------------------------------------------- |
| `dev`             | Start its Vite dev server, on http://localhost:5173/                  |
| `build`           | Build it into `apps/web/dist/`                                        |
| `preview`         | Serve that build on http://localhost:4173/, with `_headers`           |
| `test`            | Run its tests once                                                    |
| `design-system`   | Write its `tokens.css` again from its `tokens.json`                   |
| `pieces-font`     | Write the font of the chess pieces again from its package             |
| `engine-strength` | Measure the Elo of computer levels 1 to 4 by games between the levels |

[Conventions](conventions.md) says when to run `design-system` and `pieces-font`.

## The Worker: `pnpm --filter @chess/server <script>`

The Worker and the app run together in workerd, the runtime of Cloudflare Workers, as in production.

| Script              | Purpose                                                                     |
| ------------------- | --------------------------------------------------------------------------- |
| `dev`               | Run the Worker and the app on port 5173, without `_headers`                 |
| `build`             | Build the app into `apps/server/dist/client/` and the Worker beside it      |
| `preview`           | Serve that build on port 4173, with the headers of `_headers`               |
| `test`              | Run the tests of the Worker once                                            |
| `db:migrate:local`  | Apply the migrations of the accounts to the database of `dev` and `preview` |
| `deploy:production` | Apply the new migrations to the database `chess`, then deploy that build    |
| `deploy:preview`    | Apply them to `chess-preview`, then deploy that build as a preview          |
| `deploy`, `upload`  | Former names of `deploy:production` and `deploy:preview`                    |

- Its dev server and that of the app both default to port 5173: the second one started takes the
  next free port, which Vite prints.
- Workers Builds runs the two deploy scripts, on `master` and on the other branches: see
  [Deployment](deployment.md). [Set up the accounts](accounts-setup.md) gives the database, the
  secrets and the local setup.
- The deploy scripts name the generated `dist/chess/wrangler.json`, since the build also writes
  `apps/web/.wrangler/deploy/config.json`, beside the app. `wrangler d1 migrations apply`, run from
  `apps/server`, reads `wrangler.jsonc`.

`pnpm --filter @chess/rules test` runs the tests of the rules alone.

## Measure the levels of the computer

`engine-strength` plays levels 1 to 4 against each other and against levels 5 and 6, with the engine
of the site under Node.js and the settings of `apps/web/src/engine/levels.js`. It prints the score
of each pairing and the Elo of each level, anchored on the `UCI_Elo` of levels 5 and 6 (ADR 0017).

Run it again after an update of the `stockfish` package or a change of `levels.js`, and copy the
rounded ratings to `apps/web/src/game/levels/constants.js`. The full run takes about an hour.

| Option                  | Effect                                                                            |
| ----------------------- | --------------------------------------------------------------------------------- |
| `--openings <n>`        | Plays the first openings only, of `apps/web/scripts/engine/strength/constants.js` |
| `--levels`, `--anchors` | Take other levels: `--levels 3,4 --anchors 5`                                     |
| `--concurrency <n>`     | Games played at once; by default, one per processor but one                       |
| `--output <file>`       | Writes each game as a line of JSON                                                |
