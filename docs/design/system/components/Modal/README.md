# Modal

Window centered on a `scrim` for a decision that blocks what follows.

- The title is a question, one sentence says the consequence, two buttons at most: cancel on the
  left, the action on the right.
- Escape and a click on the scrim close it, except for the network modals (`alertdialog`).
- Focus is trapped in the modal and returns to the opening button when it closes.
- When the action ends or erases something, the focus goes first to the button that cancels, so
  that Enter never ends a game by mistake (#358).
- Under 720 px, the modal opens in the sheet of the design system: grip, title, sentence, then
  the action over the cancel button, both of the full width, as in `Mobile-sheet` (#358).
- Game modal: the scrim covers the board only; the clocks stay visible.
