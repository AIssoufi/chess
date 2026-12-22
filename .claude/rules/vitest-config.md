---
paths:
  - 'vitest.config.js'
  - '**/vitest.config.js'
  - 'vitest.workers.js'
---

# Vitest configs

- The `vitest.config.js` of a new app or package sets `maxWorkers: getMaxWorkers(process.env)`
  of `vitest.workers.js`, as the others do: a file-based project does not inherit it from the root
  config, and Vitest refuses to run together projects whose `maxWorkers` differ.
