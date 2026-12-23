# Cloudflare Pages

Pages is the former host. It stays as the quickest rollback of the domain until around 2026-12-30, 14
days after the move to the Worker, then it is deleted with the owner's agreement (#284).

Until then:

- it still builds the root `pnpm build`, the React app, of `master` and of every other branch, and
  links a preview URL from each pull request;
- https://chess.issoufi.fr no longer reaches it: it answers only on its own `.pages.dev` URLs, until
  the domain is [rolled back to it](domain.md#roll-the-domain-back-to-pages);
- it reads the same `_headers` as the Worker, so the site keeps its headers on either;
- it serves its own 404 page on a route of the app, which only a load from the home reaches there.

## Settings

The project is set in the Cloudflare dashboard, not in this repository:

| Setting                | Value                                                   |
| ---------------------- | ------------------------------------------------------- |
| Production branch      | `master`                                                |
| Preview branches       | All non-production branches                             |
| Framework preset       | None                                                    |
| Build command          | `pnpm build`                                            |
| Build output directory | `dist`                                                  |
| Root directory         | Empty, the repository root                              |
| Build system version   | 3                                                       |
| Node.js version        | Read from `.nvmrc` (26)                                 |
| Environment variables  | `PNPM_VERSION=12.16.1`, the version of `packageManager` |
| Custom domain          | None since 2026-12-16, when the Worker took it          |
| Production URL         | https://chess-89t.pages.dev                             |

`PNPM_VERSION` lives outside the repository: update it by hand whenever `packageManager` changes.

## Once the project is deleted

A ticket removes from this repository what only serves Pages: this page, the `PNPM_VERSION` line of
`.claude/rules/dependencies.md` and the pages of `docs/ai-workflow/` that describe its previews.
