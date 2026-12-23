# Online play

The plan of phases 4 and 5: nothing of it is built yet.

## Lobby (one Durable Object)

One object named `lobby` holds what changes every second and needs no history:

- the players online and their status (available, in a game, away), from their lobby sockets;
- the open challenges, and the queue of quick pairing per time control;
- the live public games, with their spectator counts, for "Parties en direct".

Quick pairing takes the oldest player of the queue whose rating is within 100 points, and widens
the window by 50 points every 5 seconds. When two players match, the lobby creates a `GameRoom`
and sends both of them its id.

## GameRoom (one Durable Object per game)

Each online game lives in its own object, with the Hibernation WebSocket API and SQLite storage
([0014](../decisions/0014-run-each-online-game-in-a-durable-object.md)). It holds the moves, the
clocks, the draw and rematch offers, the connection state of each player and the spectator
comments. Its rules:

- **Moves.** A move arrives as UCI (`e2e4`, `e7e8q`) with the index it expects to have. The
  object replays it on `@chess/rules`; a refused move gets an error and the full state back.
- **Clocks.** The object keeps the time left of each side and the instant the turn started. On a
  move it subtracts the time spent, adds the increment, and sends both clocks; the browsers count
  down between messages. An alarm is set at the instant the side to move runs out of time.
- **Presence.** A closed socket is not always reported at once when a phone loses its network.
  The browser sends a ping every 5 seconds during a game and every 15 seconds in the lobby,
  answered by `setWebSocketAutoResponse` without waking the object; the alarm reads the last ping
  of each player (`getWebSocketAutoResponseTimestamp`) and treats a player silent for 20 seconds as
  gone.
- **Alarms.** An object has one alarm: it is always set to the earliest of the pending
  deadlines (flag of the side to move, end of a grace, next presence check).
- **Disconnection.** When a player's socket drops, their clock pauses and a 60 second grace
  starts (the "0:52 de pause restante" of the mockup), once per game and per player: after a
  second disconnection the clock keeps running. If they come back, the game goes on. If
  not, the opponent may claim the victory or cancel the game without rating. "Quitter" in the
  mockup sends an explicit `leave`: the clock then keeps running, as its modal says.
- **Spectators** connect to the same object with a `spectator` tag. Players get the spectator
  count only. Comments and reactions are sent to the spectator sockets only, so a player never
  receives them, not even in the network tab. A signed-in player of the game is refused as a
  spectator of it; a player who opens the public link in a private window, as a guest, cannot be
  told apart. This limit is accepted: comments are free talk, not engine lines.
- **End of game.** The object computes the result, then writes the game, the comments and the
  rating changes to D1 in one batch, sends `ended` to everyone, and tells the lobby.

## WebSocket messages

JSON objects with a `type`. Every server message carries `seq`, the index of the last move, so
that a client that missed one asks for the full state.

| From the client                   | Fields                           | Who               |
| --------------------------------- | -------------------------------- | ----------------- |
| `hello`                           | `lastSeq`                        | Everyone          |
| `move`                            | `uci`, `seq`                     | Player to move    |
| `draw-offer`, `draw-answer`       | `accept`                         | Players           |
| `resign`, `leave`                 |                                  | Players           |
| `claim-victory`, `cancel`         |                                  | Player left alone |
| `quick-message`                   | `id` (one of the fixed phrases)  | Players           |
| `rematch-offer`, `rematch-answer` | `accept`                         | Players           |
| `comment`                         | `text` (280 characters at most)  | Spectators        |
| `reaction`                        | `kind` (like, heart, star, fire) | Spectators        |

| From the server                 | Fields                                                               |
| ------------------------------- | -------------------------------------------------------------------- |
| `state`                         | `fen`, `moves`, `clocks`, `turn`, `players`, `status`, `spectators`  |
| `moved`                         | `uci`, `san`, `clocks`, `seq`                                        |
| `draw-offered`, `draw-declined` |                                                                      |
| `opponent-away`                 | `graceMs`                                                            |
| `opponent-back`                 |                                                                      |
| `quick-message`                 | `from`, `id`                                                         |
| `spectators`                    | `count`                                                              |
| `comment`, `reaction`           | spectators only                                                      |
| `ended`                         | `result`, `reason`, `ratings` (before, after, delta)                 |
| `error`                         | `code`: `illegal-move`, `not-your-turn`, `game-over`, `rate-limited` |

The browser reconnects by itself: 5 attempts, 1, 2, 4, 8 then 16 seconds apart ("Tentative 3 sur
5" in the mockup), then "Connexion perdue" with "Réessayer". The round trip of the pings and of
the move acknowledgements shows "Connexion lente" when it stays above 300 ms for 5 seconds, as the
design system says. A move played while the socket is down waits in the browser ("coup en attente
d'envoi") and leaves when it reconnects, with the `seq` it expects; the `GameRoom` refuses it if
the game moved on meanwhile, and the browser then shows the state it receives.
