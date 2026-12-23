# Deployment

- **The Worker** (`apps/server`) serves the game on https://chess.issoufi.fr and on
  https://chess.issoufi-adam1.workers.dev: Workers Builds, the Git integration of Cloudflare
  Workers, builds it and deploys `master`, and every other branch as a Worker Preview with its own
  URL, after applying the new migrations of the accounts to their database (see
  [Worker settings](#worker-settings), [Accounts](accounts-setup.md) and [Domain](domain.md)). The app is
  served from the root of the domain, so Vite keeps its default `base` of `/`. Each route of the
  app answers 200 with its page on a direct load or a reload, and any other path 404 with the same
  page, whose screen « Page introuvable » links back to the game: `not_found_handling` of
  `wrangler.jsonc` is `none`, so a path that matches no static asset reaches the Worker, which
  matches it with `ROUTE_PATHS`; the root `pnpm preview` serves the page with a 200 there instead.
  A visitor of the page that the site served before the app gets the app at the next load: that
  page registered no service worker and its HTML is served with `max-age=0, must-revalidate`, so
  no cache keeps it.
- **GitHub Pages redirect** (`deploy.yml`): on a push to `master` that changes `redirect/` or the
  workflow, or when run by hand, publishes `redirect/` to the old URL,
  https://aissoufi.github.io/chess/, with a copy of its `index.html` as `404.html`. The page sends
  every URL below `/chess/` to the same path, query and fragment on https://chess.issoufi.fr, and
  falls back to the home page without JavaScript.

## Worker settings

`apps/server/wrangler.jsonc` sets the Worker: its name, `chess`, its entry, its compatibility date
and its static assets, which the Cloudflare Vite plugin points at the app it builds. Workers
Builds and the domain are set up by hand in the Cloudflare dashboard, on the owner's account, not
in this repository. Workers Builds was set up on 2026-12-08 (#282), with these settings:

| Setting                       | Value                                                         |
| ----------------------------- | ------------------------------------------------------------- |
| Worker name                   | `chess`, the `name` of `wrangler.jsonc`, which builds require |
| Git repository                | `AIssoufi/chess`                                              |
| Production branch             | `master`                                                      |
| Root directory                | Empty, the repository root, for the pnpm workspace            |
| Build command                 | `pnpm --filter @chess/server build`                           |
| Deploy command                | `pnpm --filter @chess/server run deploy:production`           |
| Builds for other branches     | Enabled                                                       |
| Non-production deploy command | `pnpm --filter @chess/server run deploy:preview`              |
| Node.js and pnpm versions     | Read from `.nvmrc` (26) and `packageManager` (12.16.1)        |
| Build variables               | None                                                          |
| API token                     | The account's existing build token, `calculator build token`  |
| `workers.dev` URL             | https://chess.issoufi-adam1.workers.dev                       |
| Custom domain                 | `chess.issoufi.fr` (see [Domain](domain.md))                  |

Both deploy commands were `run deploy` and `run upload` until the accounts (#405); the package keeps
those two scripts as aliases of the new ones until the dashboard runs the new names, so either
order of the change is safe (#412).

`issoufi-adam1` is the `workers.dev` subdomain of the account. Run `live-check.yml` by hand with
https://chess.issoufi-adam1.workers.dev as its host to check the Worker on its own URL, apart from
the domain.

To roll the site back to an earlier deployment, such as the page that the site served before the
React app (#389), open Workers & Pages › `chess` › Deployments in the Cloudflare dashboard and
choose « Rollback » on that version, or run `pnpm --filter @chess/server exec wrangler rollback
<version-id>` with an API token of the account (`wrangler deployments list` gives the ids). The
rollback takes effect at once, on the domain and on the `workers.dev` URL; the next push to
`master` deploys again, so revert the faulty commit too. A visitor whose app already installed its
service worker keeps the app until that worker finds no `sw.js` to update from: the page before
the app serves none, so the browser keeps the last one it fetched. Deploy a `sw.js` that
unregisters itself to drop it, or roll forward instead.
