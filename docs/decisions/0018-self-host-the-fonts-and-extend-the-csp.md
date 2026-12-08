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

Update of 2026-12-09 (#326): the site also serves the font of the chess pieces, a fourth font.
The `pieces` family of the tokens took the fonts of the system, and none of them is on macOS:
Chromium and Safari drew the pieces with Menlo, whose king has inner lines, and the 1.4 px
outline of the white pieces covered almost all of the white king. The designer chose Noto Sans
Symbols 2 (OFL 1.1, the `@fontsource/noto-sans-symbols-2` package), reduced to the twelve chess
pieces, U+2654 to U+265F: the symbols file of the package weighs 382 KB, the subset 6 KB, with
the same glyphs on macOS, Windows, Linux and Android. `pnpm --filter @chess/web pieces-font`
writes the subset from the package with `pyftsubset` of fontTools, and copies its license next
to it, in `apps/web/src/design-system/fonts/`; the subset is committed, so neither the build nor
the CI needs fontTools, and the package is a development dependency. Its `@font-face` in
`fonts.css` has the family name of the tokens, the `unicode-range` of the pieces and
`font-display: swap`, and the `pieces` family puts it first, before the fonts of the system that
remain as fallbacks. The screens that show a board, the home and the game, preload it with
`preloadPiecesFont`, a `<link rel="preload">` that React adds to the head. The policy needs no
change: the font is a file of the site.
