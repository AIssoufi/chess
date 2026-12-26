# Deployment

The Cloudflare Worker of `apps/server` serves the game on https://chess.issoufi.fr and on
https://chess.issoufi-adam1.workers.dev. Workers Builds, the Git integration of Cloudflare Workers,
builds and deploys it on each push:

- `master` goes to production;
- every other branch becomes a Worker Preview, with its own URL.

The new migrations of the accounts are applied to their database first: see
[Set up the accounts](accounts-setup.md). [Domain](domain.md) describes the domain, and
[Cloudflare Pages](cloudflare-pages.md) the former host.

## What the Worker answers

- The app is served from the root of the domain, so Vite keeps its default `base` of `/`.
- A route of the app answers 200 with its page, on a direct load or a reload.
- Any other path answers 404 with the same page, whose screen « Page introuvable » links back to the
  game. `not_found_handling` of `wrangler.jsonc` is `none`, so that such a path reaches the Worker,
  which matches it with `ROUTE_PATHS`. The root `pnpm preview` answers 200 there instead.

## Worker settings

`apps/server/wrangler.jsonc` sets the name of the Worker, its entry, its compatibility date and its
static assets, which the Cloudflare Vite plugin points at the app it builds. Workers Builds and the
domain are set by hand in the Cloudflare dashboard, on the owner's account, not in this repository:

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

`issoufi-adam1` is the `workers.dev` subdomain of the account. To check the Worker on its own URL,
apart from the domain, run `live-check.yml` by hand with that URL as its host.

## Roll back

In the Cloudflare dashboard, open Workers & Pages › `chess` › Deployments and choose « Rollback » on
the version. Or, with an API token of the account:

```bash
pnpm --filter @chess/server exec wrangler deployments list    # gives the ids
pnpm --filter @chess/server exec wrangler rollback <version-id>
```

- The rollback takes effect at once, on the domain and on the `workers.dev` URL.
- The next push to `master` deploys again: revert the faulty commit too.
- Cloudflare refuses a version from before the creation of a Durable Object class, such as
  `GameReferee` (#496): deploy a revert instead, which keeps the class and its line of `migrations`
  in `wrangler.jsonc`.
- A version from before the React app (#389) serves no `sw.js`, so a visitor whose app installed its
  service worker keeps the app. Deploy a `sw.js` that unregisters itself, or roll forward instead.

## The old GitHub Pages URL

`deploy.yml` publishes `redirect/` to https://aissoufi.github.io/chess/, with a copy of its
`index.html` as `404.html`, on a push to `master` that changes `redirect/` or the workflow, or when
run by hand. The page sends every URL below `/chess/` to the same path, query and fragment on
https://chess.issoufi.fr, and falls back to the home page without JavaScript.
