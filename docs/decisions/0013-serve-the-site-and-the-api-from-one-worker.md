# 0013. Serve the site and the API from one Cloudflare Worker

- Date: 2026-12-07
- Status: Accepted, supersedes [0005](0005-host-on-cloudflare-pages.md) once phase 2 ships

## Context

Cloudflare Pages serves the static build today ([0005](0005-host-on-cloudflare-pages.md)). The
redesign needs an API, WebSockets and Durable Objects. A Pages project cannot hold a Durable
Object: it must bind to a separate Worker that declares it, in production and in preview.
Cloudflare now advises Workers with static assets for new projects and brings its new features
there.

## Decision

Deploy one Worker on `chess.issoufi.fr` that serves the built `apps/web` as static assets and
runs the API, the authentication and the WebSockets, with its Durable Objects and its D1 binding
in the same `wrangler.jsonc`. The Cloudflare Vite plugin runs the Worker and the app together in
development. `_headers` keeps the cache and security headers, which Workers static assets read
too. The move happens in phase 2, with the new interface.

## Alternatives considered

- **Keep Pages and add a separate Worker** for the API and the Durable Objects: two projects to
  deploy and bind, in production and preview.
- **Another host for the server** (a Node.js server with WebSockets): a machine to run and patch,
  and a second origin, so CORS and a wider CSP.

## Consequences

- One origin for the site, the API and the WebSockets: no CORS, and `connect-src` stays close to
  `'self'` ([0018](0018-self-host-the-fonts-and-extend-the-csp.md)).
- The preview per branch of Pages is replaced by Worker Previews: with preview builds enabled in
  Workers Builds, each branch gets its own Preview, with its own variables, secrets and bindings
  (a preview D1 database), its own Durable Objects, and a URL that can sit on a custom domain so
  that the OAuth callbacks and the cookies work as in production.
- `wrangler.jsonc` sets `not_found_handling: "single-page-application"` for the routes of the
  app, and `run_worker_first` for `/api/*` and `/ws/*`.
- The README section on the Pages dashboard settings is rewritten for the Worker.
