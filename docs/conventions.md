# Conventions

## Commits

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) and name their ticket
  in a `Refs: CHESS-<n>` trailer, which the `prepare-commit-msg` hook adds on a `CHESS-<n>` branch.
- commitlint checks each commit locally and in the CI, merge, revert, fixup and bot commits aside.
- The CI checks each pull request title like a commit header, without the ticket.

## Formatting and linting

On each commit, ESLint fixes what it can in the staged JavaScript and JSX files, then Prettier
formats the staged files. The CI rejects any finding and any unformatted file.

`eslint.config.js` applies the recommended rules, and gives each folder the globals of the place it
runs in:

| Files                                                             | Globals                                                             |
| ----------------------------------------------------------------- | ------------------------------------------------------------------- |
| `apps/web/src/`, `redirect/`                                      | Browser                                                             |
| `apps/server/src/`                                                | Service worker, as in workerd                                       |
| Configs, scripts, `commitlint/`, tests of `apps/` and `packages/` | Node.js                                                             |
| `test/`, `e2e/`                                                   | Node.js and browser                                                 |
| Sources of `packages/`                                            | None: a rule that reaches for the DOM or the network fails the lint |

The React app adds the rules of hooks (`eslint-plugin-react-hooks`) and of Fast Refresh
(`eslint-plugin-react-refresh`). `eslint-plugin-react` is left out: it does not support ESLint 10
yet, and ESLint itself counts the components used in JSX as used.

## The rules package

No module of `@chess/rules` changes anything outside itself when it is imported, so its
`package.json` declares `"sideEffects": false` and the build leaves out what the app does not
import. A module may build its own frozen constants at import time, but must never change the DOM,
the network or a global then.

## Dependencies

`pnpm-workspace.yaml` declares the workspace: the applications of `apps/*` and the libraries of
`packages/*`, beside the root. The root and `@chess/web` depend on `@chess/rules` as `workspace:*`.

- `minimumReleaseAge` is 1440 minutes: pnpm resolves no version published less than a day ago.
- `catalog` declares the version of `vitest`, `@vitest/coverage-v8` and `happy-dom` once, so that
  every package runs the same Vitest with the same DOM. Each `package.json` asks for `catalog:`:
  change those versions in the catalog, as Dependabot does.
- `allowBuilds` lists the build scripts of dependencies: pnpm runs one only when it is `true`, and
  no dependency needs it. Those of `esbuild` and `workerd` are `false`, since they only check the
  binary that pnpm installs; pnpm 12 fails an install on a build script that the file does not name.
- `overrides` lifts the `glob` of `workbox-build`, which `vite-plugin-pwa` brings, to version 14:
  the version 11 it asks for depends on a `minimatch` with known advisories, and `workbox-build`
  only calls `globSync` with options that version 14 keeps.

## Styles

- The React app takes every color, size, radius and type style from the custom properties of
  `apps/web/src/design-system/tokens.css` and the `ec-` classes of `bundle.css`, never a value of
  its own.
- `bundle.css` and `tokens.json` are edited there, when the design system changes. `tokens.css` is
  generated from `tokens.json`, never edited by hand: after a change of `tokens.json`, run
  `pnpm --filter @chess/web design-system` and commit the result.
  `apps/web/test/design-system.test.js` fails until then. It also compares `tokens.css` with
  `apps/web/test/reference-tokens.css`, which changes with it.
- A text sets its font with `font: var(--type-<style>)`, which gives it a line height, and its
  letter spacing with `--type-<style>-letter-spacing`.

## The font of the chess pieces

`apps/web/src/design-system/fonts/noto-sans-symbols-2-pieces.woff2` is the subset of the twelve
pieces of `@fontsource/noto-sans-symbols-2`, never edited by hand.

- After a change of the version of that package, run `pnpm --filter @chess/web pieces-font` and
  commit the font and its license. The script needs `pyftsubset` of fontTools with its WOFF2 support
  (`pip install 'fonttools[woff]'`), which neither the build nor the CI needs.
- A component that shows a board calls `preloadPiecesFont` of
  `apps/web/src/design-system/pieces-font/` while it renders.

## Theme, motion and settings

- **Theme**: `data-theme` on `<html>`, `dark` or `light`. A first visit takes that of the device,
  and dark when it asks for none; a choice is kept under the `ec-theme` key of `localStorage`.
- **Motion**: `data-motion`, `full` or `reduced`, reduced when the visitor or the device asks for
  it. A stylesheet reduces its effects under `:root[data-motion='reduced']`, never under its own
  `prefers-reduced-motion` query, and a script reads `isMotionReduced` of
  `apps/web/src/design-system/motion/`.
- **Settings**: a component reads them with `useSettings` of `apps/web/src/settings/` and changes
  them with `updateSettings`, which applies them at once and keeps them in `localStorage`, under
  `ec-settings` with a version, the theme aside. A kept value of the wrong type falls back to its
  default alone, and the store follows the device and the other tabs. The account of a signed-in
  player keeps them too: [Accounts](accounts.md#the-settings).
