# Conventions

- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) and name their
  ticket in a `Refs: CHESS-<n>` trailer, which the `prepare-commit-msg` hook adds on a `CHESS-<n>`
  branch. commitlint checks each commit locally and in CI, merge, revert, fixup and bot commits
  aside, and the CI checks each pull request title like a commit header, without the ticket.
- Prettier formats the staged files on each commit, and the CI rejects unformatted files.
- ESLint (`eslint.config.js`) applies its recommended rules, with browser globals for `app/`,
  `apps/web/src/` and `redirect/` and Node.js globals for the configs and the tests. The sources
  of `packages/` get no global beyond the language, so that a rule reaching for the DOM or the
  network fails the lint. The React app adds the rules of hooks (`eslint-plugin-react-hooks`) and
  those of Fast Refresh (`eslint-plugin-react-refresh`); `eslint-plugin-react` does not support
  ESLint 10 yet, and ESLint itself counts the components used in JSX as used. It fixes what it
  can in the staged JavaScript and JSX files on each commit, before Prettier, and the CI rejects
  any finding.
- No module of `@chess/rules` changes anything outside itself when it is imported, so its
  `package.json` declares `"sideEffects": false`: the build of the page leaves out what it does
  not import, such as the FEN reader and writer. A module of the package may build its own
  frozen constants at import time, but must never change the DOM, the network or a global then.
- `pnpm-workspace.yaml` declares the packages of the workspace, the applications of `apps/*` and
  the libraries of `packages/*`, beside the root, which builds the page and depends on
  `@chess/rules` as `workspace:*`, as `@chess/web` does. It sets `minimumReleaseAge` to 1440
  minutes: pnpm resolves no version published less than a day ago. Its `catalog` declares the
  version of `vitest`, `@vitest/coverage-v8` and `happy-dom` once, and each `package.json` asks
  for `catalog:`, so that every package of the workspace runs the same Vitest, with the same
  DOM: change those versions in the catalog, where Dependabot bumps them too. pnpm runs no build
  script of a dependency unless the package is listed as `true` in `allowBuilds` of that file; no
  dependency needs one. Those of `esbuild` and `workerd`, which Wrangler and the Cloudflare
  plugins bring, are listed as `false`: they only check the binary that pnpm installs from the
  platform package, and pnpm 12 fails an install on a build script that the file does not name.
  Its `overrides` lift the `glob` of `workbox-build`, which `vite-plugin-pwa` brings, to version
  14: the version 11 that it asks for depends on a `minimatch` with known advisories, and
  `workbox-build` only calls `globSync` with options that version 14 keeps.
- The React app takes every color, size, radius and type style from the custom properties of
  `apps/web/src/design-system/tokens.css` and the `ec-` classes of `bundle.css`, never a value of
  its own. Both come from `docs/design/`: after a change of `tokens.json` or of the design
  system's `bundle.css`, run `pnpm --filter @chess/web design-system` and commit the result;
  `apps/web/test/design-system.test.js` fails until then. A text sets its font with a type style
  of the tokens, `font: var(--type-<style>)`, which gives it a line height, and its letter spacing
  with `--type-<style>-letter-spacing`.
- The font of the chess pieces,
  `apps/web/src/design-system/fonts/noto-sans-symbols-2-pieces.woff2`, is the subset of the
  twelve pieces of the `@fontsource/noto-sans-symbols-2` package, never edited by hand. After a
  change of the version of that package, run `pnpm --filter @chess/web pieces-font` and commit
  the font and its license: the script needs `pyftsubset` of fontTools with its WOFF2 support
  (`pip install 'fonttools[woff]'`), which neither the build nor the CI needs. A component that
  shows a board calls `preloadPiecesFont` of `apps/web/src/design-system/pieces-font/` while it
  renders.
- The theme of the app is `data-theme` on `<html>`, `dark` or `light`: on a first visit, that of
  the device, and dark when it asks for none; a choice is kept under the `ec-theme` key of
  `localStorage`. The motion is `data-motion`, `full` or `reduced`, reduced when the visitor or
  the device asks for it: a stylesheet reduces its effects under
  `:root[data-motion='reduced']`, never under its own `prefers-reduced-motion` query, and a
  script reads `isMotionReduced` of `apps/web/src/design-system/motion/`.
- The settings of the visitors live in `apps/web/src/settings/`: a component reads them with
  `useSettings` and changes them with `updateSettings`, which applies them at once and keeps them
  in `localStorage`, the theme under `ec-theme` and the others under `ec-settings`, with a
  version. A kept value of the wrong type falls back to its default alone, and the store follows
  the device and the other tabs.
