# 0014. Run each online game in a Durable Object

- Date: 2026-12-07
- Status: Accepted

## Context

An online game needs one place that receives both players' moves in order, decides whether each
is legal, runs the clocks and declares the result. The mockup also expects the clock of a player
who loses the connection to pause for 60 seconds, the game to resume after a reconnection, the
opponent to claim the victory after that delay, and spectators to comment without the players
ever seeing the comments.

## Decision

One `GameRoom` Durable Object per game, with SQLite storage and the Hibernation WebSocket API:

- it validates each move with `@chess/rules` ([0012](0012-split-the-repository-into-a-pnpm-workspace.md))
  and stores it as UCI with its index;
- it keeps the time left of each side and the instant the turn started, adds the increment, and
  sets an alarm at the instant the side to move would run out of time;
- it answers the browsers' pings with `setWebSocketAutoResponse`, so that they do not wake it,
  and treats a player whose last ping is older than 20 seconds as gone, since a phone that loses
  its network does not always close its socket;
- when a player's socket closes without `leave`, or the player is gone, it pauses that clock and
  starts a 60 second grace, after which the opponent may claim the victory or cancel without
  rating;
- its single alarm is always set to the earliest pending deadline: the flag of the side to move,
  the end of a grace, or the next presence check;
- players' and spectators' sockets carry different tags; comments and reactions go to spectator
  sockets only, players receive the spectator count only, and a signed-in player of the game is
  refused as its spectator;
- at the end, it writes the game, its comments and the rating changes to D1 in one batch.

One `Lobby` Durable Object holds the players online, the open challenges, the pairing queue and
the live games.

The message protocol is in [the architecture page](../architecture/online-play.md#websocket-messages).

## Alternatives considered

- **Peer-to-peer (WebRTC) between the players**: no server for the game, but each browser would
  have to trust the other's clock and moves, and spectators would need a relay anyway.
- **A stateless Worker with the game in D1**: every move would be a read and a write, with no
  ordering guarantee between two simultaneous messages and no place to keep the sockets.
- **A hosted real-time service** (Pusher, Ably): it relays messages but does not run our rules or
  clocks, which would move back into one of the browsers.

## Consequences

- One object per game keeps each game's messages strictly ordered, and an idle game costs nothing
  while it hibernates.
- A player who opens the public link of their own game in a private window, as a guest, can read
  the comments. This is accepted: the comments are free talk between spectators, not an engine.
- The clock is the server's: the browsers count down between messages and correct themselves on
  each `moved`. No lag compensation at first; it can be added in the object alone.
- The Durable Objects are tested with `@cloudflare/vitest-plugin`, and an online game is
  played end to end with two Playwright contexts, plus a third that spectates.
