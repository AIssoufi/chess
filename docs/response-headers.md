# Response headers

`apps/web/public/_headers` sets the response headers of the static assets, which the Worker and
Pages both read, the page of each route of the app included: a one-year immutable cache for the
hashed files of `/assets/`, and a Content Security Policy, a Permissions Policy, HSTS,
`X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` on every
page. Pages sent the last two by itself, the Worker does not; nor does it send the
`Access-Control-Allow-Origin: *` of Pages, on purpose (#285): nothing reads the files of the site
from another origin, and the API of phase 3, with its session cookies, must not allow it. The policy
only allows the scripts, styles, images, requests and workers of the site itself, `worker-src
'self'` running the worker of the engine and the service worker of the app, and
`'wasm-unsafe-eval'`, which lets the engine of the computer compile its WebAssembly and runs no
JavaScript from a string (ADR 0018), never inline code: a page must hold no `<style>`, `style`
attribute, inline script or event handler attribute. Change `frame-ancestors` in that file to embed
the game in another site. HSTS lasts one year and covers this host only, without `includeSubDomains`
or `preload`, since this repository does not serve the parent `issoufi.fr`. The rules apply to what
the static assets answer, through the assets binding too, but not to a response that the code of the
Worker builds itself: such a response sets its own headers.
