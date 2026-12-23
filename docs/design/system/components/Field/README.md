# Field

Input with its label, an optional help text and three states: neutral, valid, error.

- Always a visible `<label for>`; the placeholder is only an example.
- Valid: `ec-input--ok` and `ec-help--ok` (pseudo available). Error: `ec-input--error` and
  `ec-help--error`, message under the field, never an alert.
- The message of an error starts with the warning sign of the banners: 14 px in `ec-help__icon`, in
  `coral`, 6 px before the text, on its first line, hidden from screen readers (`aria-hidden`). A
  help text has no icon.
- Focus: `brass-ink` border and the focus ring of the site (2 px in `brass-ink`, 2 px away). A field
  in error keeps its `coral` border inside the ring.
- Height 48 px (`control-md`), `radius-md`, `ground` background even inside a card.
