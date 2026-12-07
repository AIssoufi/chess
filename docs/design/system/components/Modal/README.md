# Modal

Window centered on a `scrim` for a decision that blocks what follows.

- The title is a question, one sentence says the consequence, two buttons at most: cancel on the
  left, the action on the right.
- Escape and a click on the scrim close it, except for the network modals (`alertdialog`).
- Focus is trapped in the modal and returns to the opening button when it closes.
- Game modal: the scrim covers the board only; the clocks stay visible.
