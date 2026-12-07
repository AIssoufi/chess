# Roles

| Role           | Works in                            | Decides                                             | Never does                         |
| -------------- | ----------------------------------- | --------------------------------------------------- | ---------------------------------- |
| Owner          | GitHub and the master's session     | Scope, priorities, what players see, design entries |                                    |
| Master session | The main checkout, on `master`      | Which ticket starts next, how many run at once      | Write code, merge, edit the files  |
| Ticket session | One worktree, on branch `CHESS-<n>` | How to implement its ticket, and when it merges     | Wait for an answer, start a ticket |

## Owner

Sets the direction and the priority of each issue in the `chess roadmap` project, and decides the
entries the sessions add to [docs/design/deviations.md](../design/deviations.md). Starts the master
session, and may open the workspace of any session to talk to it directly: what the owner says
there comes first.

## Master session

One per repository, open for days in the main checkout. It takes the open issues by priority,
starts one ticket session per ticket in its own cmux workspace, with its own model and effort and
the single instruction `Traite le ticket CHESS-<n>.`, and gives every workspace the color of the
repository. When a session reports its merge, the master closes its workspace and removes its
worktree and branches. It passes the owner's answers on to the sessions that wait for them. It
never writes code, and never reviews or merges a pull request.

## Ticket sessions

One per ticket, named after it (`CHESS-19` worked on
[#19](https://github.com/AIssoufi/chess/issues/19)). A session renames its workspace after its
ticket, reads its issue, and implements only what it asks. When the design leaves a point open, it
adds an entry to the deviations, builds the option marked "Built meanwhile" and goes on, rather
than waiting for an answer. It checks the change in a browser, writes the tests, opens the pull
request and merges it once every check holds ([Checks](checks.md)). Then it sends the master one
cmux message, `DONE:` once merged or `WAITING:` with the reason it cannot merge, and stops: the
next ticket gets a new session.
