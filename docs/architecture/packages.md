# Packages

Checked on the npm registry on 2026-12-07: each one had a release in 2026 and none is
deprecated. Pin the exact versions in the lockfile when the phase that needs them starts.

Vitest is shared by the three packages: declare it once in a `catalog` of `pnpm-workspace.yaml`
and refer to it as `catalog:` in each `package.json`, so that the browser, the rules and the
Worker always run the same version. The catalog asks for `^5.1.2`, the latest stable rather than
the 5.2 beta. The `minimumReleaseAge` of the workspace already keeps a release out until it is a
day old.

| Package                                                         | Version checked | Role                                  |
| --------------------------------------------------------------- | --------------- | ------------------------------------- |
| `react`, `react-dom`                                            | 19.3.1          | Interface                             |
| `@vitejs/plugin-react`                                          | 6.3.1           | React in Vite 8 (requires Vite 8)     |
| `react-router`                                                  | 8.5.3           | Routes, declarative mode              |
| `@tanstack/react-query`                                         | 5.108.6         | REST data and its cache               |
| `vite-plugin-pwa`                                               | 2.0.0           | Service worker, offline play          |
| `sharp`                                                         | 0.35.5          | App icons drawn from the logo, build  |
| `@fontsource-variable/space-grotesk`, `inter`, `jetbrains-mono` | 5.3.1           | Self-hosted fonts                     |
| `@fontsource/noto-sans-symbols-2`                               | 5.3.1           | Font of the pieces, as a subset       |
| `stockfish`                                                     | 19.0.1          | Engine, `stockfish-19-lite-single`    |
| `wrangler`                                                      | 4.171.1         | Worker, D1, Durable Objects           |
| `@cloudflare/vite-plugin`                                       | 1.72.1          | Worker and app together in Vite       |
| `vitest`, `@vitest/coverage-v8`                                 | 5.1.2           | Tests of every package, latest stable |
| `@cloudflare/vitest-plugin`                                     | 1.10.4          | Tests of the Worker (Vitest 4 or 5)   |
| `better-auth`                                                   | 1.7.30          | Authentication, with D1 directly      |
| `auth`                                                          | 1.7.30          | Better Auth CLI, `npx auth generate`  |
| `@testing-library/react`                                        | 16.3.3          | Component tests                       |

Avoid: `@cloudflare/vitest-pool-workers` (renamed), `@better-auth/cli` (replaced by `auth`, stuck
at 1.4.21), `arctic` and `oslo` (deprecated), `kysely-d1` (no release since April 2025, and not
needed: Better Auth's Kysely adapter now reads a D1 binding itself).
