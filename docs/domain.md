# Domain

`chess.issoufi.fr` is a Custom Domain of the Worker `chess` since 2026-12-16 (#283), added by hand in
the Cloudflare dashboard, under Workers & Pages › `chess` › Settings › Domains & Routes. Cloudflare
manages its DNS record itself: a proxied `AAAA 100::`, read-only in the zone `issoufi.fr`. No Workers
Route and no CNAME are left on the name.

To check it, `curl -sI https://chess.issoufi.fr/` answers `HTTP/2 200` without the
`access-control-allow-origin: *` that Pages sends, and `live-check.yml` passes.

## Why `wrangler.jsonc` declares no `routes`

On purpose: a `wrangler deploy` without them makes no call on the routes or the Custom Domains of the
Worker, so every deployment keeps the domain of the dashboard.

Declaring it there, as a route with `custom_domain: true`, would also turn off the `workers.dev` URL,
which Wrangler keeps by default only for a Worker without `routes`, unless `workers_dev` is `true`.

## When the free plan runs out

When the Worker passes the 100,000 requests a day of the free plan, Cloudflare answers its error 1027
until midnight UTC: a Custom Domain has no failure mode, so nothing falls back to Pages.

## Roll the domain back to Pages

To roll back the code of the site instead, see [Deployment](deployment.md#roll-back).

While the Pages project exists, in this order:

1. delete the Custom Domain `chess.issoufi.fr` of the Worker;
2. create again the proxied CNAME `chess` to `chess-89t.pages.dev`;
3. add `chess.issoufi.fr` to the domains of the Pages project.

The few seconds between the first two steps are the only outage; the uptime monitor polls every 3
minutes. [Cloudflare Pages](cloudflare-pages.md) says until when that project is kept.
