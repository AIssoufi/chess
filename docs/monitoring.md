# Monitoring

- **Live check**: two checks watch https://chess.issoufi.fr in production.
  - An **uptime monitor** outside GitHub requests the home page every 3 minutes, looks for
    `Jeu d'échecs` in it, and emails the owner when the page fails or loses that text, so an
    outage is seen within minutes. It runs on the owner's Better Stack account (see
    [Uptime monitor settings](#uptime-monitor-settings)).
  - **`live-check.yml`** is the deeper check: every hour on https://chess.issoufi.fr, or by hand
    on any origin, such as https://chess.issoufi-adam1.workers.dev, the Worker's own URL, it
    checks that the site serves its home page, the scripts and styles it links, the social preview
    image, the favicons and the iOS touch icon, the security headers of `_headers` (CSP
    with `script-src 'self'`, HSTS and `nosniff`), an `immutable` cache on the hashed script, a
    404 on an unknown path, and that the old GitHub Pages URL still redirects to
    https://chess.issoufi.fr, whatever the host checked. Its hourly schedule is best effort:
    GitHub delays and drops scheduled runs under load, and from October to December 2026 it ran
    about 3 times a day instead of 24, up to 27 hours apart, so it cannot replace the monitor.
    GitHub emails a failed scheduled run to the last person who changed its `cron` line. GitHub
    pauses the schedule after 60 days without repository activity; re-enable it from the Actions
    tab.

## Uptime monitor settings

The uptime monitor is set up by hand in the Better Stack dashboard, on the owner's account, not in
this repository. It does not depend on GitHub's scheduler, which `live-check.yml` waits on:

| Setting       | Value                                                                    |
| ------------- | ------------------------------------------------------------------------ |
| Service       | Better Stack Uptime, free plan                                           |
| Monitor name  | `Échecs accueil`                                                         |
| Monitor type  | Keyword, alerting when the page does not contain the keyword             |
| URL           | `https://chess.issoufi.fr/`                                              |
| Keyword       | `Jeu d'échecs`, the title of the page, which `live-check.yml` checks too |
| Interval      | 3 minutes                                                                |
| Alert contact | The owner's email address                                                |

A failed request, an error status or a page without the keyword counts as down. A new page title
needs the new keyword in both the monitor and `live-check.yml`. To stop the alerts, pause or delete
the monitor in Better Stack, under Monitors › Échecs accueil.
