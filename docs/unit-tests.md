# Unit tests

Vitest runs the tests named `*.test.js`, or `*.test.jsx` for those of React components.

## Run them

Locally, run the tests of what you change. The CI runs the whole suite on every pull request.

| Command                                     | What it runs                                     |
| ------------------------------------------- | ------------------------------------------------ |
| `pnpm vitest related --run <changed files>` | The tests that import those files                |
| `pnpm vitest run <test file>`               | One test file                                    |
| `pnpm test --project <project>`             | One project: `web`, `server`, `rules`, `tooling` |
| `pnpm test`                                 | Every project                                    |
| `pnpm test:coverage`                        | Every project, with the coverage: for the CI     |

## The projects

`vitest.config.js` lists the projects: `tooling`, and one per folder of `apps/` and `packages/`,
which has a `vitest.config.js` of its own.

| Project   | Tests                               | Runs in                                    |
| --------- | ----------------------------------- | ------------------------------------------ |
| `web`     | `apps/web/src/`, beside each module | happy-dom, with Testing Library            |
| `web`     | `apps/web/test/`                    | Node.js                                    |
| `server`  | `apps/server/test/`                 | workerd, with the Cloudflare Vitest plugin |
| `rules`   | `packages/rules/test/`              | Node.js                                    |
| `tooling` | `test/`                             | Node.js                                    |

### `web`

It runs on top of the Vite config of the app, so that the tests compile the JSX as the build does.
`vitest.setup.js` unmounts what each test rendered. The computer is tested on a fake engine
(`apps/web/src/engine/test-utils.js`), and the canvas of the particles on a fake 2D context.

The files of `apps/web/test/` check what no component shows:

| File                                                       | What it checks                                                               |
| ---------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `build.test.js`                                            | A production build in a temporary folder (below)                             |
| `index-page.test.js`                                       | The head of the page: title, description, social networks, preview image     |
| `public-files.test.js`                                     | `robots.txt`, the sitemap, HSTS and the policy of `_headers`                 |
| `app-icons.test.js`                                        | The size and the safe zone of each icon                                      |
| `engine-files.test.js`                                     | The copy of the engine and of its license                                    |
| `engine-strength.test.js`, `engine-strength-games.test.js` | The script that measures the levels, on scripted engines and on the real one |
| `preview-headers.test.js`                                  | The plugin that sends the headers of `_headers` in `vite preview`            |
| `design-system.test.js`                                    | `tokens.css` still matches `tokens.json` and `reference-tokens.css`          |

`build.test.js` fails when the page holds inline code, which the Content Security Policy blocks,
when the stylesheet loads another font than the Latin subsets and the chess pieces (10 KB at most),
or when the service worker does not precache every file of the build.

The Vite plugins that draw the icons and copy the engine skip the tests: their tests call them.

### `server`

The Vitest config copies the page and the public files of `apps/web` as the static assets, so the
tests need no build. It also reads `_headers` in Node.js and hands its rules to `worker.test.js`,
which checks the status, the page and the headers of every route and of unknown paths.

The tests of the accounts go through the API as a page does:

- `apps/server/test/setup.js` applies the migrations of `apps/server/migrations/` to a local D1
  database.
- The secrets are test values of `vitest.config.js`; the `PasswordHasher` and `GameReferee` Durable
  Objects are the real ones.
- A spy on `fetch` catches the e-mails sent to Resend.
- workerd does not reset its storage between the tests of a file: each test empties the tables
  first, with `resetAccounts` of `apps/server/test/helpers/accounts.js`.

### `rules`

One file per module of the rules. `perft.test.js` counts the moves of reference positions; the SAN,
UCI and PGN readers and writers are checked by round trips on those positions and on the reference
games of `packages/rules/test/helpers/pgn/`.

### `tooling`

The page that redirects the old GitHub Pages URL, commitlint, the `prepare-commit-msg` hook (in
temporary Git repositories), the helpers of the browser tests and the number of test workers.

## Workers

Outside the CI, Vitest runs two test files at once at most, since the agents' sessions share one
server and each worker of `server` starts a workerd. In the CI, it keeps its default.

A new app or package sets `maxWorkers` from `vitest.workers.js` in its own config: a project does
not inherit it from the root, and Vitest refuses to run together projects whose values differ.

## Coverage

`pnpm test:coverage` prints a V8 summary of the `src/` of every app and package, and writes an HTML
report to `coverage/`, which Git ignores. It fails when one of them, on its own files, drops under
the thresholds of `vitest.config.js`: 100% of lines and functions, 99% of statements, 98% of
branches. The `check` job of the CI runs it; locally, only write the tests of your new code.
