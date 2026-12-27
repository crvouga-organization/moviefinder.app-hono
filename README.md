# MovieFinder

MovieFinder runs on Bun, Hono, and PostgreSQL. The application can run locally
with its own configuration. Merging a change runs checks only. This repository
has no active deployment target.

## Local development

Use Bun 1.4 or newer, Git, and a dedicated PostgreSQL database. Install the
locked dependencies and copy the example file for your first setup.

```sh
bun install --frozen-lockfile
cp .env.example .env
```

Bun reads `.env` automatically. Keep credentials out of source control and use
separate MovieFinder values for each environment.

- Set `DATABASE_URL` to your database connection string. For first setup, the
  role needs permission to create the `moviefinder_app_hono` schema and its
  objects. The runtime role needs access to that schema, tables and sequences.
- Set `BETTER_AUTH_URL` to the exact browser origin, including any custom port.
  Local development uses `http://localhost:8787`. Generate a unique
  `BETTER_AUTH_SECRET` with at least 32 random bytes.
- Set `TMDB_API_READ_ACCESS_TOKEN` to fetch movie and TV data. SMS sign-in
  requires `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_SERVICE_SID`
  for a Twilio Verify service.

Confirm that the effective `DATABASE_URL` points to the intended development
database. On a fresh database, initialize the schema with `bun run migrate`.
This manual command can rebuild tables, indexes and views. Review changes and
back up existing data before applying them to any populated database.

Run `bun run dev` to build CSS and start the server. Set `PORT` to override
the port and update `BETTER_AUTH_URL` to match. `GET /health` reports process
liveness without contacting the database or external services.

## Checks and packaging

`bun run check` runs formatting, filename and schema checks, TypeScript, Bun
tests and the CSS build. The same command runs in CI on pull requests, pushes
to `main` and manual runs. It needs no database or service credentials.

`bun run build` followed by `bun run start` runs the app on port 8080 by
default. The Dockerfile packages the app with the same port. Supply environment
variables at runtime. The image excludes local environment files and migration
scripts.

Before hosting MovieFinder, provide project-owned credentials, verify the
database and its backup, and define the infrastructure in OpenTofu. Image
publication, migration, hosting and DNS changes are outside CI.
