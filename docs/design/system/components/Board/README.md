# Board

The chessboard: 8 × 8 buttons, coordinates in the corners, pieces as solid Unicode glyphs.

## Orientation

Seen from white, a1 (bottom left) is **dark** and h1 is light: a square is light when file +
rank is even, with a = 0 and ranks from 1 to 8. Flipping the board reverses the display order,
not the colors of the squares.

## Square states

| State                       | Token                                      |
| --------------------------- | ------------------------------------------ |
| Light / dark square         | `board-light` / `board-dark`               |
| Last move                   | `board-last-light` / `board-last-dark`     |
| Selected piece              | `board-select-light` / `board-select-dark` |
| Possible move, empty square | 30 % dot in `board-hint`                   |
| Possible capture            | ring 7 % thick in `board-hint`             |
| King in check               | radial `coral` glow                        |

## Pieces

Glyphs ♚ ♛ ♜ ♝ ♞ ♟ followed by U+FE0E (which prevents the emoji rendering), font `pieces`, 80 % of
the square. White: `piece-white` with a 1.4 px `piece-black` outline. Black: `piece-black`.

## Interaction and accessibility

- Each square is a `<button>` with an `aria-label` such as « e4, cavalier blanc ». Arrows move,
  Enter chooses.
- Click then click, or drag and drop. An illegal move shakes the piece for 200 ms and brings it
  back.
- Sizes: 600 px in a game (desktop), 460 px on the home screen, full width minus 16 px on mobile.
- Animations: see the Animations section of the design system README.
