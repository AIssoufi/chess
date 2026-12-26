/**
 * The shapes that the game sources hand to the game screen, which the board, the player strips,
 * the move list and the end of game card read without knowing the mode of the game.
 */

/**
 * @typedef {'white' | 'black'} Color
 */

/**
 * @typedef {object} Piece
 * @property {string} type The type of the piece, such as `'knight'`.
 * @property {Color} color The color of the piece.
 */

/**
 * @typedef {object} PlayedMove
 * @property {number} ply The number of the move in the game, from 1 for the first move of white.
 * @property {string} uci The move in UCI, such as `'e7e8q'`, as the saved game keeps it.
 * @property {string} notation The move in French algebraic notation, such as `'exd8=D#'`.
 * @property {string} from The square the piece left.
 * @property {string} to The square the piece reached.
 * @property {Piece} piece The piece that moved, a pawn for a promotion.
 * @property {Piece | null} captured The piece taken, the pawn taken en passant included.
 * @property {string | null} capturedSquare The square of the piece taken, which differs from `to`
 *   for an en passant capture.
 * @property {{ from: string, to: string } | null} rook The squares of the rook of a castling.
 * @property {string | null} specialMove One of `SPECIAL_MOVES` of `@chess/rules`, or `null`.
 * @property {string | null} promotion The type of the new piece of a promotion, or `null`.
 */

/**
 * @typedef {object} GameOutcome
 * @property {string} outcome One of `GAME_OUTCOMES`.
 * @property {Color} color The side to play.
 * @property {Color | null} winner The winning side, after a checkmate or a resignation.
 * @property {boolean} isCheck Whether the king of the side to play is in check.
 * @property {string | null} drawReason One of `DRAW_REASONS` of `@chess/rules`, after a draw by
 *   another rule than the stalemate.
 */

/**
 * @typedef {object} GameView
 * @property {Readonly<Record<string, Piece>>} pieces The piece of each square that holds one.
 * @property {Color} turn The side to play.
 * @property {Readonly<Record<string, readonly string[]>>} legalMoves The squares each piece of the
 *   side to play can reach, by the square of the piece; empty once the game is over.
 * @property {string | null} checkSquare The square of the king in check, if any.
 * @property {GameOutcome} outcome What the position leaves the side to play in.
 * @property {boolean} isOver Whether the game is over.
 * @property {readonly PlayedMove[]} moves The moves played, in order.
 * @property {PlayedMove | null} lastMove The last move, `null` before the first one.
 */

/**
 * @typedef {object} GameStatus
 * @property {string} title What the side panel says first, such as `Aux blancs de jouer`.
 * @property {string | null} detail What it adds after a dot, such as `le roi blanc est en échec`.
 * @property {boolean} [isPending] Whether the game waits for another player to move, such as the
 *   computer while it thinks, which a spinner shows in place of the dot of the turn.
 */

/**
 * @typedef {object} GameEnding
 * @property {string} title The result, such as `Les noirs gagnent` or `Pat`.
 * @property {string} subtitle How the game ended, such as `Échec et mat en 27 coups.`.
 * @property {boolean} isWin Whether the card celebrates a win, with the brass title and the golden
 *   glow of the board, rather than a draw.
 */

/**
 * @typedef {object} PlayerInfo
 * @property {string} name The name of the player, such as `Blancs` in a local game.
 * @property {string} [detail] What follows the name, such as `niveau 4` for the computer.
 */

/**
 * @typedef {object} MoveRequest
 * @property {string} from The square of the piece to move.
 * @property {string} to The square it moves to.
 * @property {string} [promotion] The type of the new piece of a pawn that reaches its last rank.
 */

/**
 * What a game screen plays: the local game, the game against the computer, and later the online
 * game. The screen reads it without knowing which one it is.
 *
 * @typedef {object} GameSource
 * @property {string} id The id of the game, the same from its first move to its end, a reload
 *   included; a new game takes another one.
 * @property {GameView} view The game as the board and the panels show it.
 * @property {string} title The name of the mode, such as `Partie locale`.
 * @property {string} timeControl What follows the name of the mode: the time control, such as
 *   `Sans limite`, or the level of the computer, such as `niveau 4`.
 * @property {string | null} settingsPath The path of the settings of the game, which « Changer »
 *   opens, `null` for a mode without settings.
 * @property {Color} perspective The side shown at the bottom of the board, unless the player turns
 *   it around: the side of the person at this screen.
 * @property {boolean} isOfflineCapable Whether the game plays without network, the reload of its
 *   page included, which the screen then says.
 * @property {Readonly<Record<Color, PlayerInfo>>} players The player of each color.
 * @property {Color | null} playableColor The side whose pieces the person at this screen may move
 *   now, `null` while it may move none.
 * @property {GameStatus} status What the side panel says about the game.
 * @property {GameEnding | null} ending The result, once the game is over.
 * @property {boolean} [wasOverAtOpening] Whether the game was already over when the screen opened,
 *   such as after a reload: the screen then shows its final position without the end of game card,
 *   which only a game that ends there opens (#262).
 * @property {boolean} canFlipEachTurn Whether the board may turn to the side to play at each move.
 * @property {boolean} [canUndo] Whether `undo` may take back a move now: once the person at this
 *   screen has played a move and while the game goes on.
 * @property {boolean} [canDeclareDraw] Whether `declareDraw` may end the game now, while it goes
 *   on.
 * @property {boolean} [canResign] Whether `resign` may end the game now, while it goes on.
 * @property {string} [resignationText] What the modal that confirms the resignation says of its
 *   consequence: who gives up and who wins, such as `Les blancs abandonnent et les noirs gagnent
 *   la partie.`.
 * @property {(move: MoveRequest) => boolean} play Plays a move of `playableColor`; returns whether
 *   it was legal and played.
 * @property {() => boolean} [undo] Takes back the last move of the person at this screen, with
 *   the reply that followed it, if any, such as that of the computer; returns whether it did. The
 *   first move taken back is always one of that person. Absent for a mode that cannot, whose
 *   screen then shows no « Annuler le coup ».
 * @property {() => boolean} [declareDraw] Ends the game on a draw that the players agree to;
 *   returns whether it did. Absent for a mode that cannot, whose screen then shows no « Déclarer
 *   nulle ».
 * @property {() => boolean} [resign] Ends the game on the resignation of the player at this
 *   screen, the side to play when two players share it; returns whether it did. Absent for a mode
 *   that cannot, whose screen then shows no « Abandonner ».
 * @property {() => void} startNewGame Starts a new game of the same mode.
 */

export {};
