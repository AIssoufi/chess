# How the figures were measured

- Each commit was checked out in a detached worktree outside the repository, then removed.
- Machine: macOS on Apple silicon, Node.js 24.22.0, npm 12.2.0 for the npm commits, pnpm 12.14.0
  for the pnpm commits. The section of [Node.js 26](lint-browser-tests-and-node-26.md) ran the
  branch on Node.js 26.13.0. The machine was shared with other jobs, so the times vary between
  runs.
- The Node.js 26 section comes from `measure-migration.mjs` instead of the method of the other
  bullets: it runs the base in a detached worktree and the branch in its own, in turn, three times
  each, and gives the median time of the runs (`performance.now()`) and the sizes of the builds
  (`zlib.gzipSync`).
- The page of the [workspace](workspace.md) uses the same method, on Node.js 26.14.0 and pnpm
  12.16.1: base `34df4a5` against the final state of #226. Each install also deletes the
  `node_modules` of the packages.
  The coverage figures come from the `json-summary` reporter of Vitest, summed over the files of
  each package; the base has no package, so its figure for the rules sums the files that moved.
- Times are the median of three runs of `/usr/bin/time -p`, with a warm cache: the npm cache and
  the pnpm store already held the packages. The install deletes `node_modules` before each run,
  then runs `npm ci` or `pnpm install --frozen-lockfile`.
- pnpm 12 refuses the ignored build script of esbuild on c65212a, whose allowlist sits in the
  `pnpm` field of `package.json`. That commit was measured with the `pnpm-workspace.yaml` of
  `a3c41a6`, which allows it.
- Sizes are those of `dist/assets/` after `pnpm build`, the same after each of the three builds,
  or of the files of `app/` for the commits without a build. Gzip sizes come from
  `gzip -c <file> | wc -c`, summed over the files when there are several.
- The dev server start is Vite's "ready in", median of three starts.
- Audit advisories come from `npm audit --json` after `npm ci`, or from `pnpm audit --json` after
  the install, run on 2026-10-20, so an old commit also counts the advisories published after it.
- Lockfile lines come from `wc -l`, and direct dependencies from `dependencies` and
  `devDependencies` of `package.json`.
- The headers come from `curl -sI` on 2026-10-20 (see
  [0005](../decisions/0005-host-on-cloudflare-pages.md)).
- The figures of the section of [ESLint](lint-browser-tests-and-node-26.md) come from #41 and its
  decision record.
- The CI durations come from the `startedAt` and `completedAt` of the jobs in the GitHub API
  (`gh run view <id> --json jobs`), on runs that were never rerun.
- The `check` job before Playwright is the median over three runs of one tree, pushed as separate
  commits to a throwaway branch: 36 s, 32 s and 23 s (d0def0e, c518834, 351e746). After, #100 had
  a single run (96a1348), so the median is over that run and the `push` run of its merge into
  `master` (a9d9266).
- The figures of #110: before, three green runs of `master` (69bfeda, 42fcbe7, de5bc7b); after,
  the two runs of its pull request. The first one failed on the lockfile query before the e2e
  job, after a green `check` job (the 32 s of the #110 table).
- The `check` job of the Node.js 26 section: before, three green runs of `master` before the merge
  of #130, 40 s, 40 s and 43 s (7bdcc62, 674fbe4, 8f53ec3); after, the single run of #130
  (2be0cf1) and the `push` run of its merge into `master` (244a762).
