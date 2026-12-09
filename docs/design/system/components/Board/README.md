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

## Coordinates

The file letters along the bottom row and the rank numbers along the left column, in the corner
of their square, keep 4.5:1 on every state of the square: players read them to write or call a
move, even though screen readers skip them and read the name of each square instead.

| Square                                      | Class                   | Color                  | Contrast         |
| ------------------------------------------- | ----------------------- | ---------------------- | ---------------- |
| Light, plain, last move or selected         | `ec-coord`              | `board-coord-on-light` | 5.11, 4.77, 4.73 |
| Dark, plain                                 | `ec-coord--on-dark`     | `board-coord-on-dark`  | 5.02             |
| Dark, last move or selected (it turns pale) | `ec-coord--on-dark-lit` | `piece-black`          | 5.02, 6.93       |

## Pieces

Glyphs ♚ ♛ ♜ ♝ ♞ ♟ followed by U+FE0E (which prevents the emoji rendering), font `pieces`, 80 % of
the square: Noto Sans Symbols 2, which the site serves, so that the outline never covers the inner
lines of a system font (#326). The same in both themes, as the board:

| Piece | Fill          | Outline (`-webkit-text-stroke`)          | Shadow (`text-shadow`) |
| ----- | ------------- | ---------------------------------------- | ---------------------- |
| White | `piece-white` | `piece-white-outline`, 1.4 px `#1b201d`  | `shadow-piece`         |
| Black | `piece-black` | `piece-black-outline`, 0.6 px light line | `shadow-piece`         |

The outline is not decoration: without it, a white piece fades into a light square, and a black
one into a dark square. A piece takes the classes `ec-piece ec-piece--white` or
`ec-piece ec-piece--black` of `bundle.css`; the board sets its font and its size.

## Interaction and accessibility

- Each square is a `<button>` with an `aria-label` such as « e4, cavalier blanc ». Arrows move,
  Enter chooses.
- Click then click, or drag and drop. An illegal move shakes the piece for 200 ms and brings it
  back.
- The mouse cursor shows a hand only over what plays (deviation #397): a piece of the side to move
  that has a legal move, the selected one included, and the squares that the selected piece can
  move to (`pointer`). Every other square shows the arrow (`default`), and so does the whole board
  while a promotion waits for its piece, while the computer thinks and once the game is over.
  During a drag, the cursors of #395 below apply.
- Drag and drop, in detail (deviation #395, from #317):
  - the cursor is an open hand (`grab`) over a piece of the side to move, and a closed hand
    (`grabbing`) while it is dragged, as over the handle of the sheets;
  - past 8 px of movement, the piece is selected, its moves show, and it follows the pointer,
    centered under it, raised and enlarged as a selected piece; a press that does not move stays a
    click;
  - after a refused drop, the piece stays selected, its moves shown;
  - dropped on its own square or off the board, it slides back to its square without a jolt and
    stays selected;
  - while it is dragged, and until it settles on a square, the piece is drawn above everything
    else, the board, its rounded corners and the panel included, and follows the pointer anywhere
    in the window: the edge of the board never cuts it;
  - on a touch screen, a finger on a piece of the side to move drags it rather than scrolling the
    page; anywhere else on the board, it scrolls the page.
- The board of the home screen has no action: it is a picture (`role="img"`), without buttons,
  named after its position, « Échiquier, position après 1. e4 e5 2. Cf3 ». The side to move is
  not in that name, since the card next to the board says it.
- Sizes: 600 px in a game (desktop), 460 px on the home screen, full width minus 16 px on mobile.
- Animations: see the Animations section of the design system README.
