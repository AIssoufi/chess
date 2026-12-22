---
paths:
  - 'package.json'
  - '**/package.json'
  - 'pnpm-workspace.yaml'
  - 'pnpm-lock.yaml'
---

# Dependencies and pnpm

- pnpm is pinned by `packageManager`; no dependency runs build scripts. If one ever must, allow it
  in `allowBuilds` of `pnpm-workspace.yaml`, never in `package.json`; a new one that only checks
  its binary, as `esbuild` and `workerd` do, is listed there as `false`.
- A change of `packageManager` needs the same version in `PNPM_VERSION` of the Cloudflare Pages
  settings, outside the repository, as long as the Pages project exists: say so in the pull request,
  so that the owner changes it. Workers Builds reads `packageManager` itself.
