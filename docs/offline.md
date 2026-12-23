# Offline play and updates

`vite-plugin-pwa` builds the service worker, `sw.js`, with Workbox. The app registers it once its
page has loaded, in a production build alone.

## What works without a network

The worker precaches every file of the build, about 2.4 MB: `index.html`, the scripts, stylesheet
and fonts of `/assets/`, the icons, the web app manifest, and the engine of `/engine/` with its
license and the script of its worker, in `/engine-worker/`. After one visit:

- it answers every address of the app with the precached `index.html`, and the local game and the
  game against the computer play to their end;
- an address that needs the server, an unknown path included, shows the « Hors ligne » state, whose
  « Réessayer » loads the page again. The app shows the page of the address as soon as the network
  comes back;
- it leaves the addresses under `/api/` to the Worker (`navigateFallbackDenylist`), so that the
  links of the e-mails of the accounts reach it from a browser that knows the site (#459).

## The installed app

`vite-plugin-pwa` writes `manifest.webmanifest` and links it from the page: « Jeu d'échecs », short
name « Échecs », in French, opened at `/` as a standalone app, with the `ground` of the dark theme
as its colors (deviation #382).

A Vite plugin of `apps/web/scripts/app-icons/` draws the icons from `docs/design/assets/` with sharp
each time Vite starts (deviation #374):

| Source         | Icons                                                                               |
| -------------- | ----------------------------------------------------------------------------------- |
| `favicon.svg`  | `favicon.svg`, `favicon-32.png`                                                     |
| `app-icon.svg` | The iOS touch icon (180 px), those of the manifest (192 and 512 px, `any maskable`) |

The page gives a `theme-color` per appearance of the device, then the app sets both to the `ground`
of the theme it shows, so that the theme chosen in the header or the settings wins.

## How a deployment reaches the visitors

Without a banner, and without breaking a game in progress:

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

`apps/web/test/build.test.js` checks that the worker skips the wait, claims the pages and reloads
none.
