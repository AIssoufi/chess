---
paths:
  - 'apps/server/wrangler.jsonc'
  - 'apps/server/package.json'
  - 'apps/server/vite.config.js'
  - '.github/workflows/**'
  - 'redirect/**'
---

# Hosting

- The Worker of `apps/server` serves the site: Workers Builds, set up in the Cloudflare dashboard,
  builds it with `pnpm --filter @chess/server build` and runs its `deploy` script on `master` (see
  "Worker settings" in the README). No workflow deploys it: `.github/workflows/deploy.yml` only
  publishes the page that redirects the old GitHub Pages URL.
- `chess.issoufi.fr` is a Custom Domain of the Worker, set in the dashboard and not in
  `wrangler.jsonc`, whose lack of `routes` keeps it and the `workers.dev` URL at each deployment
  (see "Domain" in the README).
- Cloudflare Pages, the former host, still builds the root `pnpm build`, the app of `apps/web`, and
  stays as a fallback that the domain no longer reaches until its removal (#284).
