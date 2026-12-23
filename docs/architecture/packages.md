# Packages

What each dependency is for. The `package.json` of each package gives the versions, and
`pnpm-workspace.yaml` those that the packages share.

| Package                                                         | Role                                                         |
| --------------------------------------------------------------- | ------------------------------------------------------------ |
| `react`, `react-dom`                                            | Interface                                                    |
| `@vitejs/plugin-react`                                          | React in Vite                                                |
| `react-router`                                                  | Routes, declarative mode                                     |
| `@tanstack/react-query`                                         | REST data and its cache                                      |
| `vite-plugin-pwa`                                               | Service worker, offline play                                 |
| `sharp`                                                         | App icons drawn from the logo, at build time                 |
| `@fontsource-variable/space-grotesk`, `inter`, `jetbrains-mono` | Self-hosted fonts                                            |
| `@fontsource/noto-sans-symbols-2`                               | Font of the pieces, as a subset                              |
| `stockfish`                                                     | Engine, `stockfish-19-lite-single`                           |
| `wrangler`                                                      | Worker, D1, Durable Objects                                  |
| `@cloudflare/vite-plugin`                                       | Worker and app together in Vite                              |
| `vitest`, `@vitest/coverage-v8`                                 | Tests of every package                                       |
| `@cloudflare/vitest-plugin`                                     | Tests of the Worker                                          |
| `better-auth`                                                   | Authentication, with D1 directly                             |
| `auth`                                                          | Better Auth CLI, run with `npx auth generate`, not installed |
| `@testing-library/react`                                        | Component tests                                              |

Avoid: `@cloudflare/vitest-pool-workers` (renamed `@cloudflare/vitest-plugin`), `@better-auth/cli`
(replaced by `auth`), `arctic` and `oslo` (deprecated), `kysely-d1` (no release since April 2025,
and not needed: Better Auth's Kysely adapter reads a D1 binding itself).
