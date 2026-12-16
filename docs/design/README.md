# Design of the redesign

What the redesigned game looks like and how it behaves, for the agents who build it. The
[architecture](../architecture.md) says how it is built; the [decisions](../decisions/) 0011 to
0018 say why.

| Folder or file                   | Content                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------ |
| [`mockup/`](mockup/)             | Source of the 85 artboards, an index, and how to read them                     |
| [`screens/`](screens/)           | A screenshot of each artboard, named after its file                            |
| [`system/`](system/)             | The design system: rules, `bundle.css`, reference `tokens.css`, 16 components  |
| [`tokens.json`](tokens.json)     | Every value of the design system: colors of both themes, type, spacing, radii… |
| [`assets/`](assets/)             | Favicon, app icon and horizontal logo                                          |
| [`deviations.md`](deviations.md) | Archive of the gaps found until 2026-12-08; new ones are `deviation` issues    |

## The product

A chess game in the browser: two players on one screen, online against a friend or a stranger,
or against the computer.

| Feature                   | What it does                                                                                                                  |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Two players on one screen | No account and no network needed. The board can flip at each turn.                                                            |
| Online play               | A friend joins by a link, or the lobby finds an opponent of the same level. Rated or casual games, from 1 minute to no limit. |
| Against the computer      | 8 levels, from beginner to grandmaster, with hints, undo and an evaluation bar as options.                                    |
| Spectators                | Any guest can follow a public game and comment on it with a pseudo. The players do not see the comments during the game.      |
| Progress                  | A free account keeps the history, the wins, losses and draws, an Elo rating per time control and the rank among the players.  |
| Review                    | Move by move analysis, evaluation curve, accuracy of each player, sharing by link or as PGN.                                  |

## The identity in one idea: the board first

The board is the lightest and most contrasted element of the screen, the interface around it
stays dark and calm, and one accent color, brass, shows what is active or what to do.

### Colors

Dark theme by default, light theme as an option. The choice is kept; on the first visit, the
theme follows the device.

| Role                 | Dark                  | Light                       |
| -------------------- | --------------------- | --------------------------- |
| Page background      | `#0d0f0e`             | `#f5f1e8`                   |
| Cards                | `#151917`             | `#ffffff`                   |
| Text                 | `#eee9df`             | `#1a1d1b`                   |
| Secondary text       | `#a3aba5`             | `#5c645f`                   |
| Brass accent         | `#e3b448`             | `#e3b448` (text: `#8a5f00`) |
| Success, online      | `#8fb89f`             | `#3f7a58`                   |
| Danger, loss, live   | `#f07a62`             | `#a84430`                   |
| Light / dark squares | `#dcd3be` / `#4e6e5d` | the same                    |

In the light theme, avatars keep their mid tones with a dark letter; the board and the pieces do
not change. Every text keeps a 4.5:1 contrast in both themes. Meaning never rests on color alone:
a result or a status is always written.

### Type

- **Space Grotesk** for titles.
- **Inter** for text and buttons.
- **JetBrains Mono** for every figure: clocks, ratings, time controls, move notation (in French:
  R, D, T, F, C).

### Components

Sixteen components cover the whole interface: button, field, tabs, choice tile, chip, switch,
card, badge, avatar, player strip with clock, move list, banner, toast, modal, skeleton and board.
The same heights everywhere (48 px by default, 52 px for the primary action, at least 44 px for
any touch target) and the same radii (12 px for controls, 20 px for cards).

### Animations

Each effect explains a movement; none delays the game.

| Moment     | Effect                                                                   |
| ---------- | ------------------------------------------------------------------------ |
| Selection  | The piece rises, the possible moves appear (dots and rings).             |
| Move       | 220 ms slide with a slight bounce, squares of the last move highlighted. |
| Capture    | The captured piece bursts into 12 shards with a ripple, then flies away. |
| Check      | Pulsing red glow under the king.                                         |
| Castling   | The king slides, the rook jumps over it in an arc.                       |
| Promotion  | Column of light, the four pieces open in a fan.                          |
| Win        | Confetti in the board colors and a golden glow.                          |
| Loss, draw | The king tips over; on a draw, both kings light up.                      |

When the device asks for reduced motion, everything becomes a simple fade, without particles or
confetti. Sounds turn off in one click.

### Every state has its screen

- **Loading**: skeletons that follow the exact shape of the final screen, shown after 200 ms.
- **Empty lists**: one sentence that explains and one action to get out.
- **Network**: slow connection, automatic reconnection, connection lost with the clock paused,
  opponent gone with a victory to claim after 60 seconds, moves sent as soon as the network is
  back.
- **Offline**: the game on one screen and the game against the computer stay available.
- **Errors**: game not found, expired invitation, full game, server unreachable.

### Mobile

Under 720 px, the header shrinks and the navigation moves to a bottom bar. In a game, that bar
becomes the action bar (chat, moves, flip, draw, resign), the board takes the full width, and the
modals become sheets that slide up from the bottom. The sub-pages (history, review, settings,
computer settings, sign-in) have a top bar with a back button in place of the logo.

A phone held sideways, 500 px high at most, has no artboard. The decision on deviation #391 gives
the game screens a layout of their own there, without the header: the board on the left, as high
as the screen less `space-2` above and below, and on the right a column with the mark of the logo,
which leads home, the strip of the top player, the status line, the move list, which scrolls alone,
the strip of the bottom player and the action bar of a phone, `space-3` apart. The promotion, the
confirmations and the end of game card open in the windows of a desktop, never in sheets, and stay
inside the screen. The other screens keep their layout and scroll.

### Accessibility

Full keyboard play on the board (arrows, Enter), always visible focus, each square announced
(« e4, cavalier blanc »), the moves played read by screen readers, a label on every icon button.

## When the build differs from the design

The mockup and the architecture cannot foresee everything. When an agent has to build something
that differs from them, or finds them wrong, unclear, contradictory or incomplete, it does not
decide alone: it opens the gap as a deviation of its ticket, a GitHub issue labelled `deviation`,
builds the closest safe option, and goes on. The designer or the owner answers each issue on
GitHub ([the designer's guide](../deviations/README.md), in French), and a decision that changes
the design is carried into these sources by the pull request that applies it: the designer edits
no file here. A new design package arrives as an issue `Paquet de design : <nom>`, labelled
`design-package`: a ticket session copies its files here unchanged, then, once that pull request is
merged, opens one issue per ticket of the package's `TICKETS.md`, which the master schedules.
[`deviations.md`](deviations.md) keeps the gaps written until 2026-12-08, with the decision taken
on each one.
