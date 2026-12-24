---
paths:
  - 'apps/**'
  - 'docs/architecture.md'
  - 'docs/architecture/**'
---

# Redesign

- The redesign is specified in the design artifact of the project, the only source of the mockups
  and the design system (private: never write its link nor its identifier in this public
  repository), in `docs/architecture.md` with the pages it lists, and in ADRs 0011 to 0018 of
  `docs/decisions/`.
- How to read a mockup:
  - Only the palette `classique` of its board is the design. The others belong to directions that
    the owner did not keep.
  - Its inline styles are a picture of the result, not code to copy: build with the tokens and the
    `ec-` classes. The CSP refuses style attributes (ADR 0018).
  - Its French texts are the copy of the site, but fix the punctuation spaces: a plain space before
    `: ! ? ;` is a non-breaking one on the site. Names, dates and figures are examples.
- The design files that the app reads are in `apps/web/src/design-system/`: `tokens.json`,
  `bundle.css` and the logos of `assets/`. Keep them as they are when they differ from the artifact:
  that difference is a deviation too.
- When what you build differs from the mockup, the design system or the architecture, or when
  they are wrong, unclear or silent, do not decide alone: that gap is a deviation like any other
  (see "Rules" in the root `CLAUDE.md`).
