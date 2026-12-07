# PlayerStrip

Strip above and below the board: avatar, pseudo, rating, network dot, captured pieces, clock.

- Player to move: brass border (`ec-player--active`) and `ec-clock--active` clock.
- Under 20 seconds: `ec-clock--low` (coral) and a tick sound every second.
- Captured pieces: 18 px glyphs, followed by the material advantage (+2) if any.
- Network dot: a sage dot, or signal bars (see Banner) when the connection degrades.
