# Échecs design system

The design system of chess.issoufi.fr: colors, type, spacing, components, animations and icons.
The drawn screens are in [the mockup](../mockup/), and its **Carte des actions** artboard says
where every button leads.

Rule for the code: **no hard-coded value**. Each color, size, radius or shadow comes from a token
of [`tokens.json`](../tokens.json) (CSS custom property `--token-name`, see the reference
[`tokens.css`](tokens.css)), and each component uses an `ec-` class of [`bundle.css`](bundle.css).
When no token covers a need, add the token first, then use it.

## Principles

1. **The board first.** The board is the lightest and most contrasted element of each screen; the
   interface around it stays dark and calm.
2. **One accent.** Brass (`brass`) marks what is active or what to do: primary button, player to
   move, selection. Never decoration.
3. **Meaning never rests on color alone.** Win, loss, online, offline: always a word or an icon
   too.
4. **Every state has its screen.** Loading, empty, error, offline, slow connection: all of them
   are drawn, none is left to chance.
5. **Motion explains.** An animation shows where a piece comes from and where it goes; it never
   delays the game.

## Themes

Two themes, `dark` (the default) and `light`, set by `data-theme` on `<html>`. On the first visit,
the theme follows `prefers-color-scheme`; then the choice made with the header button is kept
(`localStorage` key `ec-theme`, and the account settings once signed in). The board and the pieces
keep the same colors in both themes. Before the app sets `data-theme`, `tokens.css` already gives
a device set to light the light theme, so that its first paint is never dark.

## Colors

| Role        | Tokens                                                                                                  |
| ----------- | ------------------------------------------------------------------------------------------------------- |
| Backgrounds | `ground` (page), `surface-1` (cards), `surface-2` (elements inside a card)                              |
| Lines       | `line`                                                                                                  |
| Text        | `ink`, `ink-soft`, `ink-muted`, `ink-faint` (from the strongest to the most discreet)                   |
| Accent      | `brass`, `brass-hover`, `on-brass` (text on brass), `brass-ink` (brass text)                            |
| Signals     | `sage` (success, online), `coral` (danger, loss, live)                                                  |
| Banners     | `warn-bg` / `warn-line`, `ok-bg` / `ok-line`, `danger-bg` / `danger-line`                               |
| Board       | `board-light`, `board-dark`, `board-last-*`, `board-select-*`, `board-hint`, `board-coord-*`, `piece-*` |
| Other       | `scrim`, `track-off`, `skeleton`, `skeleton-shine`                                                      |

Every text keeps a 4.5:1 contrast on its background in both themes. `ink-faint` is never used for
an action.

The default board is « Sauge ». The boards « Bois » and « Ardoise » of the settings, listed under
`color.boards` of `tokens.json`, replace its `board-*` colors in both themes with
`data-board="wood"` or `data-board="slate"` on `<html>` (#337); `board-hint` stays the same.

## Type

- **Space Grotesk** (`--font-display`) for titles: `display`, `result`, `title-1` to `title-4`.
- **Inter** (`--font-sans`) for text: `body-lg`, `body`, `body-sm`, `caption`. Buttons in Inter 600.
- **JetBrains Mono** (`--font-mono`) for every figure and notation: clocks, ratings, time
  controls, moves.
- **Noto Sans Symbols 2** (`--font-pieces`) for the chess pieces, reduced to the twelve pieces,
  U+2654 to U+265F, about 6 KB (#326). The fonts of the system after it in the family are only
  fallbacks: the site serves this one, so that the pieces are the same on every system.
- The four fonts are self-hosted: those of the texts bundled from the `@fontsource-variable`
  packages, that of the pieces generated from `@fontsource/noto-sans-symbols-2`
  ([ADR 0018](../../decisions/0018-self-host-the-fonts-and-extend-the-csp.md)). The mockup loads
  the fonts of the texts from Google Fonts; the site never does.

Each style of the type scale is a custom property: `--type-<style>`, a `font` shorthand of its
weight, its size, its line height and its family, and `--type-<style>-letter-spacing`, `normal`
when `tokens.json` gives none. A text sets its type with that shorthand, and never sets a size
without its line height:

```css
.ec-clock {
  font: var(--type-clock);
  letter-spacing: var(--type-clock-letter-spacing);
}
```

Only the weight may change afterwards (`font-weight: 600`), never the size nor the line height,
so that no layout depends on the `normal` line height of a font (#266).

A screen has one `h1`. Page titles in `title-1` (40 px), sections in `title-2`, cards in
`title-3`.

## Spacing, radii, sizes

- Spacing: `space-1` (4) to `space-10` (88). Pages: top padding `space-8`, max width 1,200 to
  1,320 px, side margins `clamp(16px, 4vw, 40px)`.
- Radii: `radius-sm` 8 (badges), `radius-md` 12 (buttons, fields, tabs), `radius-lg` 16 (player
  strips, banners), `radius-xl` 20 (cards, modals), `radius-board` 14, `radius-pill`.
- Heights: `control-sm` 40, `control-md` 48 (default), `control-lg` 52 (primary action),
  `icon-button` 44. Every touch target is at least 44 px.

## Components

Button, Field, Tabs, Choice, Chip, Switch, Card, Badge, Avatar, PlayerStrip, Banner, Toast, Modal,
Skeleton, MoveList, Board: one folder each in [`components/`](components/), with its rules and a
`preview.html` that renders it with `tokens.css` and `bundle.css`. In React, one component per
folder, which sets the `ec-` classes; the props take the variant names
(`variant="primary" | "secondary" | "danger" | "ghost"`, `size="sm" | "md" | "lg"`).

## Animations

All in CSS or with the Web Animations API, without a library; the particles and confetti use one
`<canvas>` layer. With `prefers-reduced-motion: reduce`, or the setting « Réduire les animations »,
every animation becomes a 150 ms fade, without particles or confetti.

| Effect     | Duration and easing             | Detail                                                                 |
| ---------- | ------------------------------- | ---------------------------------------------------------------------- |
| Selection  | 120 ms ease-out                 | The piece rises 6 px, scale 1.1, drop shadow.                          |
| Move       | 220 ms cubic-bezier(.2,.8,.2,1) | Slide, 4 px bounce on arrival, squares of the last move in pale brass. |
| Capture    | 600 ms, shards over 1.6 s       | 12 shards and a ripple, then the piece flies to the player's reserve.  |
| Check      | 2 × 500 ms                      | Pulsing coral glow under the king, blinking clock.                     |
| Castling   | 320 ms, rook 80 ms later        | The king slides, the rook jumps over it in an arc.                     |
| Promotion  | 400 ms, spring                  | Column of light, the 4 pieces open in a fan.                           |
| Win        | 3 s, then the glow stays still  | Confetti in the board colors, golden glow, bouncing card.              |
| Loss, draw | 600 ms ease-in-out              | The king tips over; on a draw, both kings light up.                    |
| Skeleton   | 1.5 s linear, looping           | `skeleton-shine` sweeps from left to right.                            |

Sounds (can be turned off, muted when the browser blocks audio): click, piece on wood, capture
knock, short alert, final chord, low note.

## Required states

Every screen that loads data has a skeleton (after 200 ms), an empty state and an error state with
« Réessayer ». The online game screens also have: slow connection, reconnecting, connection lost,
opponent gone, move waiting to be sent. Network rules, as
[the architecture](../../architecture/online-play.md#websocket-messages) implements them:

- Slow connection: a round trip above 300 ms for 5 seconds.
- Automatic reconnection after 1, 2, 4, 8 then 16 s.
- The clock of a disconnected player pauses for 60 s, once per game; after that delay, the
  opponent may claim the victory.
- Moves played while the connection is down leave when it comes back, in order.

## Icons

Stroke icons as inline SVG: 2 px stroke (2.2 for the small ones), round caps and joins,
`stroke="currentColor"`, 18 or 20 px in a 44 px target. No emoji in the interface. Chess pieces
are Unicode glyphs (see Board), never images.

## Logo and favicon

The mark is a 2 × 2 square: ivory, sage, sage, brass, with corners rounded at 22 %; next to it, the
word « Échecs » in Space Grotesk 700. The files are in [`../assets/`](../assets/):

- `favicon.svg`: the main favicon, sharp at every size.
- `app-icon.svg`: 512 px app icon on a `ground` background, 26 % safe margin (works as
  « maskable »).
- `logo-horizontal.svg`: the full logo, for a dark background.

In `<head>`:

```html
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="icon" href="/favicon-32.png" sizes="32x32" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/manifest.webmanifest" />
<meta name="theme-color" content="#0d0f0e" media="(prefers-color-scheme: dark)" />
<meta name="theme-color" content="#f5f1e8" media="(prefers-color-scheme: light)" />
```

The apple touch icon (180 px) and the manifest icons (192 and 512 px, purpose `any maskable`) are
PNG files generated from `app-icon.svg` at build time.

## Tone and copy

The copy of the mockup is the copy of the site. When a new text is needed:

- French, `vous`, short sentences. Say what happens and what the person can do.
- No long dash, no jargon. Thousands take a thin space (1 254).
- Buttons in the infinitive or the imperative as usage goes (Jouer maintenant, Réessayer). A
  confirmation modal has a question as its title (Abandonner la partie ?).
- Move notation in French: R, D, T, F, C.
- French typography: a non-breaking space before `:`, `!`, `?` and `;`, as the current tests of
  the repository check. The mockup uses plain spaces there: fix them in the code.

## Accessibility

Full keyboard play, visible brass focus, an `aria-label` on each icon button, `role="status"` for
the banners, `role="alertdialog"` for the network modals, and the moves played read aloud
(« Cavalier prend en f7, échec »).

Focus ring: 2 px `brass-ink`, offset 2 px. In the dark theme it is the brass of the mockup; in
the light theme, the dark brass keeps 5:1 on `ground`, where brass has 1.7:1, under the 3:1 that
WCAG asks of a focus indicator.
