import { applyD1Migrations } from 'cloudflare:test';
import { env } from 'cloudflare:workers';

// Each test file starts on an empty local D1 with the tables of `migrations/`, as the database of
// the site has them once `deploy:production` applied them. The writes of each test are undone
// after it.
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
