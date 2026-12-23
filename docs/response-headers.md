# Response headers

`apps/web/public/_headers` sets the response headers of the static assets, the page of each route of
the app included. The Worker and Pages both read it, and its comments explain each directive.

| Files       | Headers                                                                                                                                  |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `/assets/*` | An immutable cache of one year, since their names hold a hash of their content                                                           |
| Every file  | Content Security Policy, Permissions Policy, HSTS, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` |

## What the Content Security Policy forbids

- The page only loads scripts, styles, images and workers of the site itself, and only sends
  requests to it.
- No inline code: a page must hold no `<style>`, `style` attribute, inline script or event handler
  attribute.
- `worker-src 'self'` runs the worker of the engine and the service worker of the app.
  `'wasm-unsafe-eval'` lets the engine compile its WebAssembly, and runs no JavaScript from a string
  (ADR 0018).
- No other site can embed the game: change `frame-ancestors` to allow one.

## Limits to know

- The rules apply to what the static assets answer, through the assets binding too, but not to a
  response that the code of the Worker builds itself: such a response sets its own headers.
- HSTS lasts one year and covers this host only, without `includeSubDomains` or `preload`, since
  this repository does not serve the parent `issoufi.fr`.
- The Worker does not send the `Access-Control-Allow-Origin: *` of Pages, on purpose (#285): nothing
  reads the files of the site from another origin, and the API of the accounts, with its session
  cookie, must not allow it.
