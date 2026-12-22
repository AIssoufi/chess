---
paths:
  - 'apps/**'
  - 'e2e/**'
  - 'playwright.config.js'
---

# The app and the Worker that serves it

- The Worker builds the React app of `apps/web` itself, with the plugins of
  `apps/web/vite.config.js` and the Cloudflare Vite plugin of `apps/server/vite.config.js`, serves
  its page on every route of the app and a 404 elsewhere, and the browser tests run against that
  build in workerd: a change of the app or of `_headers` reaches them without a step of its own.
- A new route of the app goes in `ROUTE_PATHS` of `apps/web/src/routes/constants.js`, which the
  Worker reads too.
- `apps/web/public/_headers` sets the headers of every response of the static assets, the page of
  each route included, on the Worker as on Pages, but not of a response that the code of the Worker
  builds itself: set those in the Worker.
- The Content Security Policy of `apps/web/public/_headers` forbids inline code: a page holds no
  `<style>`, `style` attribute, inline script nor event handler attribute. The browser tests apply
  that policy and fail on any console error, a blocked style or script included.
