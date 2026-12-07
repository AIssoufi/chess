# Deviations

Every gap between the [design](README.md) or the [architecture](../architecture.md) and what is
built, and the decision taken on it. The implementing agents write the entries; the owner's side
writes the decisions. An entry stays here once decided, as the record of why the code differs from
the mockup.

## How to add an entry

Add it at the end of "Open entries", numbered after the last entry of the file, in the pull request
of the ticket that found it, and name the entry in the pull request body. Then build the option
marked "Built meanwhile" and go on: an open entry never blocks a ticket unless its "Blocks" line
says so.

```md
### D-001. Short title of the gap

- Found in: CHESS-<n>, <date>
- Where: <artboard file(s), ADR or section of the architecture, code path>
- Kind: missing | contradiction | not feasible | better option | unclear
- The design says: <what the mockup, the design system or the architecture says, quoted or
  pointed to precisely>
- The problem: <why it cannot or should not be built as it is, with evidence>
- Options: <A, B, C, with their cost and their effect on the players>
- Built meanwhile: <the option in the code now, the closest to the design that is safe>
- Blocks: no | <what cannot ship before a decision>
- Decision: open
```

When the decision is taken, the entry moves to "Decided entries" with its `Decision` line
filled in (the option chosen, by whom, the date) and, if the code must change, the ticket that
changes it.

## Open entries

None yet.

## Decided entries

None yet.
