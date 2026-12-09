-- The tables of Better Auth 1.7 (ADR 0016), as its CLI writes them for SQLite with the options of
-- `src/auth/createAuth.js`: e-mail and password, and the rate limit kept in the database, since a
-- Worker keeps nothing in memory between two requests. Generated with
-- `pnpm dlx auth@1.7.30 generate` on an empty database; `test/auth/schema.test.js` checks that
-- Better Auth finds nothing to add to it.
--
-- The photo of a user and the IP address and the browser of a session stay null: the privacy page
-- promises never to keep them (#416), and the hooks of `src/auth/hooks.js` clear them before each
-- write. The rate limit keeps a hash of its keys, never the IP address itself
-- (`src/auth/rateLimitStorage.js`).
--
-- Wrangler applies the migrations in order and records them in `d1_migrations`: never change this
-- file once applied, add the next one instead (README, « Worker settings »).

create table "user" (
  "id" text not null primary key,
  "name" text not null,
  "email" text not null unique,
  "emailVerified" integer not null,
  "image" text check ("image" is null),
  "createdAt" date not null,
  "updatedAt" date not null
);

create table "session" (
  "id" text not null primary key,
  "expiresAt" date not null,
  "token" text not null unique,
  "createdAt" date not null,
  "updatedAt" date not null,
  "ipAddress" text check ("ipAddress" is null),
  "userAgent" text check ("userAgent" is null),
  "userId" text not null references "user" ("id") on delete cascade
);

create table "account" (
  "id" text not null primary key,
  "accountId" text not null,
  "providerId" text not null,
  "userId" text not null references "user" ("id") on delete cascade,
  "accessToken" text,
  "refreshToken" text,
  "idToken" text,
  "accessTokenExpiresAt" date,
  "refreshTokenExpiresAt" date,
  "scope" text,
  "password" text,
  "createdAt" date not null,
  "updatedAt" date not null
);

create table "verification" (
  "id" text not null primary key,
  "identifier" text not null,
  "value" text not null,
  "expiresAt" date not null,
  "createdAt" date not null,
  "updatedAt" date not null
);

create table "rateLimit" (
  "id" text not null primary key,
  "key" text not null unique,
  "count" integer not null,
  "lastRequest" bigint not null
);

create index "session_userId_idx" on "session" ("userId");

create index "account_userId_idx" on "account" ("userId");

create index "verification_identifier_idx" on "verification" ("identifier");
