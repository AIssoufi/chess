# Cloudflare Pages

- **Cloudflare Pages**, the former host, stays as a fallback until its retirement, planned 14 days
  after the move of the domain, around 2026-12-30 (#284). It still builds the root `pnpm build` of
  `master` and of every other branch, the React app, and links a preview URL from each pull
  request (see [Cloudflare Pages settings](#cloudflare-pages-settings)), but
  https://chess.issoufi.fr no longer reaches it: it answers only on its own `.pages.dev` URLs,
  until the domain is rolled back to it (see [Domain](domain.md)). Both hosts read the same
  `_headers`, so the site keeps its headers on either. Pages serves its own 404 page on a route of
  the app, which only a load from the home reaches there.

## Cloudflare Pages settings

The Pages project, the former host, stays in the Cloudflare dashboard, not in this repository,
until its retirement (see [Domain](domain.md)):

| Setting                | Value                                                   |
| ---------------------- | ------------------------------------------------------- |
| Production branch      | `master`                                                |
| Preview branches       | All non-production branches                             |
| Framework preset       | None                                                    |
| Build command          | `pnpm build`                                            |
| Build output directory | `dist`                                                  |
| Root directory         | Empty, the repository root                              |
| Build system version   | 3                                                       |
| Node.js version        | Read from `.nvmrc` (26)                                 |
| Environment variables  | `PNPM_VERSION=12.16.1`, the version of `packageManager` |
| Custom domain          | None since 2026-12-16, when the Worker took it          |
| Production URL         | https://chess-89t.pages.dev                             |

`PNPM_VERSION` lives in the Pages settings, outside the repository: update it by hand whenever
`packageManager` changes.
