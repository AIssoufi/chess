# The rules API

Besides `Chessboard` and its values, `@chess/rules` exports the SAN writer and reader, the FEN
and UCI functions, and the PGN writer and reader.

The SAN writer serves the PGN, in standard English SAN (section 8.2.3 of the PGN standard), and
the move lists, in French SAN:

- `toSan({ move, promotedType, isCheck, isCheckmate, rivalSquares, language })` writes a move
  that `Chessboard#move` or `playUci` returned, such as `Nbd7`, `exd8=Q#` or `O-O-O`. `language`
  is one of `SAN_LANGUAGES`, `'en'` (`K Q R B N`, the default) or `'fr'` (`R D T F C`); castling,
  capture, promotion, check and mate signs are the same in both, and an en passant capture takes
  no suffix. Pass the check and the mate of the side to play after the move, and, for a move of
  `Chessboard#move`, the promoted type once the promotion is chosen: a move of `playUci` names it
  in its `promotion`. It returns `null` for an unknown language, a malformed move or a promotion
  without a valid new piece.
- `getRivalSquares({ game, from, to })`, called before the move, lists the other pieces of the
  same kind that could legally reach the target square, which `toSan` tells apart by file, then
  rank, then square.
- `parseSan({ game, san })` reads a move in English SAN in the position of a game, without
  playing it, and returns the legal move it names as `{ from, to, promotion }`, the shape of
  `parseUci`, which `toUci` writes and `playUci` plays. It reads what `toSan` writes and the usual
  variants: `0-0` and `0-0-0`, a promotion without `=` (`e8Q`), a needless file or rank (`Ngf3`),
  and a `+` or `#` that it does not check, followed by `!`, `?`, `!!`, `??`, `!?` or `?!`. It
  returns `null` for a game that is over or awaits a promotion, and for a SAN that is malformed
  (French letters, a pawn capture without its file, `Kg1` for a castling), illegal, wrong about
  its capture or its promotion, or ambiguous: it never guesses between two legal moves.

The FEN and UCI functions:

- `loadFen(fen)` builds a game from a FEN of four to six fields, whose halfmove clock and fullmove
  number default to 0 and 1. The game counts its position once for the repetition rule, has no
  captured piece, and is over at once in a finished position. A FEN that the model cannot play
  throws `Invalid FEN "<fen>": <reason>`.
- `toFen(game)` writes the six fields of the position of a game. Its en passant field names the
  square behind every pawn that has just moved two squares, as the FEN standard says, though the
  repetition rule counts that square only where a pawn can take; `loadFen` reads both forms. It
  returns `null` while a promotion is pending, and for a value that is not a `Chessboard`.
- `STARTING_FEN` is the FEN of the starting position.
- `parseUci(uci)` reads a UCI move, such as `e2e4` or `e7e8q`, into
  `{ from, to, promotion }`, where `promotion` is the type of the promotion piece (`'queen'`) or
  `null`. Castling is the king's two-square move (`e1g1`). It returns `null` for anything that is
  not a well-formed move: not a string, a wrong length, a square off the board, the same square
  twice (the null move `0000`), an unknown or uppercase promotion letter, or any other character.
- `toUci({ from, to, promotion })` writes such a move back, or returns `null` for a bad square or
  a promotion that is not a promotion piece type. The boolean `promotion` that `move` returns is
  refused: name the piece, or leave the field out.
- `playUci({ game, uci })` plays a UCI move on a game, `move` then `promote` when a pawn reaches
  the last rank. It returns what `move` returns, with `promotion` holding the type of the
  promotion piece or `null`, so that `toUci` writes it back. It returns `null` and leaves the game
  unchanged when the move is not well-formed or illegal, a promotion lacks its letter, another
  move has one, the game is over or a promotion is pending.

The PGN writer builds the PGN of a finished game, which the server stores and the review screen
shares:

- `toPgn({ moves, fen, tags, result, termination })` replays the UCI moves of a game, as the
  server stores them, from the initial position or from `fen`, and writes the export format of
  the PGN standard (section 8): the Seven Tag Roster, `Event`, `Site`, `Date`, `Round`, `White`,
  `Black` and `Result`, with `?`, `????.??.??` and `*` for a missing or malformed value; then, in
  the ASCII order of their names, `BlackElo`, `FEN` and `SetUp` for a game from a set-up position,
  `Termination`, `TimeControl` and `WhiteElo`; an empty line, the movetext in English SAN with
  its move numbers (`12...` before a first move of black) and the result, on lines of less than
  80 characters, and an empty line. `tags` holds `event`, `site`, `date` (a `Date`, written as its
  day in UTC, or `'1858.??.??'`), `round`, `white`, `black`, `timeControl` (`'180+2'`, `'-'`),
  `whiteElo` and `blackElo`. Tag values are escaped (`\"`, `\\`), a newline or a tab becomes a
  space, and a value is cut to 255 characters.
- The model gives the result and a `normal` termination of a game it ends: checkmate, stalemate
  and each draw rule. A resignation, a flag fall or an agreed draw come from `result`, one of
  `PGN_RESULTS` (`'1-0'`, `'0-1'`, `'1/2-1/2'`, `'*'`), and `termination`, one of
  `PGN_TERMINATIONS` (`'normal'`, `'time forfeit'`, `'abandoned'`…); without them the game is
  unfinished, `*` and `unterminated`.
- It returns `null` when `moves` is not an array, `fen` is not a FEN that `loadFen` reads, or a
  move is not well-formed UCI or not legal where it is played.

The PGN reader reads a stored game back, for the review screen to replay it move by move:

- `parsePgn(pgn)` reads one game, as `toPgn` or another program writes it, and returns
  `{ tags, fen, moves, result, game }`: every tag by its name (`{ Event: 'Paris', ECO: 'C60' }`),
  unescaped; the FEN of the starting position, that of the `FEN` tag or `STARTING_FEN`; the moves
  in UCI, as `toPgn` takes them; the result, one of `PGN_RESULTS`, from the game termination
  marker, else the `Result` tag, else `*`; and the game once every move is played. It reads the
  moves with `parseSan`, with or without their move numbers, and skips the comments (`{…}` and
  `;` to the end of the line), the lines that start with `%`, the numeric annotation glyphs
  (`$14`), the suffix annotations and the variations `(…)`, nested or not. Windows and old Mac OS
  line ends and a byte order mark are read too.
- It reads the whole game or throws `Invalid PGN: <reason>`, never returning a game replayed in
  part: a value that is not a string, a text without a game, a comment, a string or a variation
  never closed, a `}` or a `)` that closes nothing, an unexpected character, a malformed or
  repeated tag pair, a `FEN` tag that `loadFen` refuses (its error is the `cause`), a move that
  `parseSan` refuses, named with its number, such as
  `move 12... Nf6 is malformed, illegal or ambiguous`, a result that differs from the `Result`
  tag, and any text after the result, such as a second game.
