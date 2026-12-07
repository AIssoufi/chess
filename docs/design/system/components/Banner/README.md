# Banner

Status banner at the top of the game area. One at a time: the most serious one wins.

| Variant   | Case                                       |
| --------- | ------------------------------------------ |
| `--warn`  | Slow connection, reconnecting.             |
| `--ok`    | Back online (disappears after 3 s).        |
| `--error` | Server unreachable, opponent disconnected. |
| neutral   | Offline, move waiting to be sent.          |

`role="status"`; blocking errors become a modal (`role="alertdialog"`).
