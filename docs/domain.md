# Domain

`chess.issoufi.fr` is a Custom Domain of the Worker `chess` since 2026-12-16 (#283), added by hand
in the Cloudflare dashboard, under Workers & Pages › `chess` › Settings › Domains & Routes.
Cloudflare manages its DNS record itself: a proxied `AAAA 100::`, read-only in the zone
`issoufi.fr`. No Workers Route and no CNAME are left on the name. The check:
`curl -sI https://chess.issoufi.fr/` answers `HTTP/2 200` without the
`access-control-allow-origin: *` that Pages sends, and `live-check.yml` passes on
https://chess.issoufi.fr.

`wrangler.jsonc` declares no `routes`, on purpose: a `wrangler deploy` without them makes no call
on the routes or the Custom Domains of the Worker, so every deployment keeps the domain of the
dashboard. Declaring it there, as a route with `custom_domain: true`, would also turn off the
`workers.dev` URL, which Wrangler keeps by default only for a Worker without `routes`, unless
`workers_dev` is set to `true`.

A Custom Domain has no failure mode, unlike the route that served the domain from 2026-12-08 to
2026-12-16 and failed open to Pages: when the Worker passes the 100,000 requests a day of the free
plan, Cloudflare answers its error 1027 until midnight UTC.

To roll the domain back to Pages while the Pages project exists, in this order: delete the Custom
Domain `chess.issoufi.fr` of the Worker, create again the proxied CNAME `chess` to
`chess-89t.pages.dev`, then add `chess.issoufi.fr` to the domains of the Pages project. The few
seconds between the deletion of the Custom Domain and the creation of the CNAME are the only
outage; the uptime monitor polls every 3 minutes. To roll back the code of the site instead, see
[Worker settings](deployment.md#worker-settings).

The Pages project is kept 14 days after the move, until around 2026-12-30, as the quickest
rollback, then deleted with the owner's agreement (#284); a ticket then removes from this repository
what only serves Pages: the next section, the `PNPM_VERSION` line of
`.claude/rules/dependencies.md` and the pages of `docs/ai-workflow/` that describe its previews.
