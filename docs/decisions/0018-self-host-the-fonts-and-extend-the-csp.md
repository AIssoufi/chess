# 0018. Self-host the fonts and extend the Content Security Policy

- Date: 2026-12-07
- Status: Accepted

## Context

`app/public/_headers` only lets the site load what it serves itself, with no inline script or
style. The design system uses three web fonts (Space Grotesk, Inter, JetBrains Mono), which the
mockup loads from Google Fonts. The redesign also adds WebSockets, a WebAssembly engine in a
worker ([0017](0017-run-stockfish-in-the-browser.md)) and a service worker.

## Decision

- Self-host the three fonts, as variable WOFF2 files bundled by Vite (the
  `@fontsource-variable/space-grotesk`, `inter` and `jetbrains-mono` packages, Latin subset), so
  that `default-src 'self'` covers them and no request leaves the site.
- Extend the policy only where the redesign needs it:
  - `script-src 'self' 'wasm-unsafe-eval'` for the engine;
  - `worker-src 'self'` for the engine and the service worker;
  - `connect-src 'self' wss://chess.issoufi.fr`, the explicit `wss:` for browsers that do not
    match WebSockets with `'self'`.
- Keep `style-src 'self'`: React sets styles through the DOM, which the policy allows, and the
  components use the classes of the design system, never style attributes in markup.

## Alternatives considered

- **Load the fonts from Google Fonts**: one less build step, but two more hosts in the policy and
  a request to Google for every visitor.
- **`'unsafe-inline'` for styles**, to copy the mockup's inline styles: it would let an injected
  style run, which the current policy forbids on purpose.

## Consequences

- The fonts add about 150 KB on the first visit, cached for a year under `/assets/`.
- The comments of `_headers` document each new source, as they do today, and the test of the
  public files checks the new policy.
