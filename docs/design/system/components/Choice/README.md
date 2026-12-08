# Choice

Single choice tile: time control, computer level, color, level at sign-up.

- Each tile is a `<button type="button" role="radio">` with `aria-checked`, inside a group
  `role="radiogroup"`, as in `Main.dc.html`. Only one is on, in brass.
- Time controls: 1+0 Bullet, 3+2 Blitz, 10+0 Rapide, 30+0 Classique, ∞ Sans limite.

## Rules

- Type: the tile sets `caption` itself, since a `<button>` does not inherit the font of the page;
  `ec-choice__main` in `mono` at 18 px in 600, `ec-choice__sub` in `caption`. No line of the tile
  takes the `normal` line height of a font (#266).
- Keyboard focus: a 2 px `brass-ink` outline, offset 2 px, as on the buttons, never removed.
