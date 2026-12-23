# 0019. License the code under PolyForm Strict

- Date: 2026-12-22
- Status: Accepted

## Context

The repository is public, and since 2018 its `LICENSE` was the MIT license, which lets anybody do
anything with the code, resale included, as long as the notice stays with it. The owner wants
people to read the code, download it and run it for a noncommercial purpose, and nothing else.

## Decision

Put the code under the [PolyForm Strict License 1.0.0](https://polyformproject.org/licenses/strict/1.0.0),
as the owner decided for all his public repositories (#513):

- `LICENSE` holds the official text word for word, under the line of the copyright. The text is
  never adapted: a changed text would no longer be this license.
- Each `package.json` says `SEE LICENSE IN` with the path of that file, the form npm gives to a
  license without an SPDX identifier.
- The README says in plain words what is allowed and what is not, and what the license does not
  cover.

## Alternatives considered

- **Stay under MIT**: it allows what the owner refuses, to change the code, publish it again and
  sell it.
- **PolyForm Noncommercial 1.0.0**, of the same family: it forbids the sale, but lets anybody
  change the code and publish it again.
- **No license at all**: nobody could copy the code, but nobody would know that they may run it.

## Consequences

- The project is no longer open source: the license forbids changes, new works based on the code
  and its distribution.
- What was already published stays under MIT, which cannot be taken back from those who received
  it. The history of git is not rewritten: the versions before this change keep the MIT text in
  their own `LICENSE`.
- The repository stays public, so the
  [terms of GitHub](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service)
  (section D.5) still let its users view it and fork it within GitHub, whatever the license says.
- Stockfish is not covered. It stays a separate program under its own license, the GNU GPL
  version 3: the site serves it as files of its own, with the text of that license in
  `/engine/COPYING`, and the app only exchanges UCI messages with it
  ([0017](0017-run-stockfish-in-the-browser.md)).
- The font of the chess pieces stays under the SIL Open Font License 1.1, whose text is next to it
  ([0018](0018-self-host-the-fonts-and-extend-the-csp.md)), and every dependency keeps its own
  license.
- As in 0017, this record is not legal advice.
