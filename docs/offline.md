# Offline play and updates

The React app of `apps/web` registers a service worker, `sw.js`, that `vite-plugin-pwa` builds with
Workbox, once its page has loaded, in a production build alone. It precaches every file of the
build:
`index.html`, the hashed scripts, stylesheet and fonts of `/assets/`, the icons and the web app
manifest, and the engine of `/engine/`, its WebAssembly and its license, about 2.4 MB. After one
visit, the app loads without a network: the worker answers every address of the app with the
precached `index.html`, and the local game and the game against the computer play to their end.
It leaves the addresses of the API, under `/api/`, to the Worker (`navigateFallbackDenylist`), so
that the links of the e-mails of the accounts reach it from a browser that knows the site (#459).
While the device is offline, an address that needs the server, an unknown path of phase 2
included, shows the « Hors ligne » state, whose « Réessayer » loads the page again; the app shows
the page of the address again as soon as the network comes back.

The app can be installed. `vite-plugin-pwa` writes `manifest.webmanifest` and links it from the
page: « Jeu d'échecs », short name « Échecs », in French, opened at `/` as a standalone app, with
the `ground` of the dark theme as its colors (deviation #382). A Vite plugin of
`apps/web/scripts/app-icons/` draws the icons from `docs/design/assets/` with sharp each time Vite
starts, as D-002 decided: `favicon.svg` and `favicon-32.png` from `favicon.svg`, and the iOS touch
icon (180 px) and the icons of the manifest (192 and 512 px, `any maskable`) from `app-icon.svg`.
The page gives a `theme-color` per appearance of the device, then the app sets both to the
`ground` of the theme it shows, so that the theme chosen in the header or the settings wins.

A deployment reaches the visitors in four steps, without breaking a game in progress:

1. On each load of a page of the app, the browser fetches `sw.js` again, past its HTTP cache. A new
   deployment changes it, since it lists the revision of every precached file.
2. The new worker installs beside the old one and downloads the files that changed, while the open
   pages go on with the old ones.
3. It then takes over at once (`skipWaiting` and `clientsClaim`) without reloading any page, and
   deletes the files of the old version (`cleanupOutdatedCaches`). An open game goes on with the
   code that its page already loaded: the app loads its script with the page, and a game against
   the computer starts its engine before its first move.
4. The next load of a page, a reload or a new tab, runs the new version, which reads back the local
   game that `localStorage` keeps after each move.

The update is silent: no banner asks to reload. `apps/web/test/build.test.js` checks that the
worker skips the wait, claims the pages and reloads none.
