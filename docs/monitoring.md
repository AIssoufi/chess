# Monitoring

Two checks watch https://chess.issoufi.fr in production, and both e-mail an alert.

## Uptime monitor settings

It requests the home page every 3 minutes from outside GitHub, so an outage is seen within minutes.
It is set by hand in the Better Stack dashboard, on the owner's account, not in this repository:

| Setting       | Value                                                                    |
| ------------- | ------------------------------------------------------------------------ |
| Service       | Better Stack Uptime, free plan                                           |
| Monitor name  | `Échecs accueil`                                                         |
| Monitor type  | Keyword, alerting when the page does not contain the keyword             |
| URL           | `https://chess.issoufi.fr/`                                              |
| Keyword       | `Jeu d'échecs`, the title of the page, which `live-check.yml` checks too |
| Interval      | 3 minutes                                                                |
| Alert contact | The owner's email address                                                |

- A failed request, an error status or a page without the keyword counts as down.
- A new page title needs the new keyword in both the monitor and `live-check.yml`.
- To stop the alerts, pause or delete the monitor in Better Stack, under Monitors › Échecs accueil.

## The live check (`live-check.yml`)

Every hour on https://chess.issoufi.fr, or by hand on any origin, such as the Worker's own URL,
https://chess.issoufi-adam1.workers.dev, it checks:

- the home page, the scripts and styles it links, the social preview image, the favicons and the iOS
  touch icon;
- the security headers of `_headers` (CSP with `script-src 'self'`, HSTS and `nosniff`), and an
  `immutable` cache on the hashed script;
- a 404 on an unknown path;
- that the old GitHub Pages URL still redirects to https://chess.issoufi.fr, whatever the host
  checked.

It cannot replace the monitor: GitHub delays and drops scheduled runs under load. From October to
December 2026 it ran about 3 times a day instead of 24, up to 27 hours apart.

- GitHub emails a failed scheduled run to the last person who changed its `cron` line.
- GitHub pauses the schedule after 60 days without repository activity: re-enable it from the
  Actions tab.
