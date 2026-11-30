# @robusta/api

The HTTP API of robusta.build: one Node.js server, which the sites call from the browser. It sends no email and sets no cookie.

Designs: `features/joinlist/joinlist.design.md` (join route), `features/leavelist/leavelist.design.md` (leave routes).

## Routes

- `POST /waitlists/rooftop`: body `{ "email", "website" }`. 200 `{ "status": "joined" }`, also when `website` is non-empty or absent (the address is then quarantined and not listed). 422 `wrong-address`. 400 when the body is not an object. 413 above the body limit.
- `POST /waitlists/rooftop/leave`: body `{ "email" }`. The address is normalised (trimmed, lowercased) and removed. 200 `{ "status": "left" }` whether the address was removed, unknown or already removed. 422 `wrong-address`. 400, 403, 413 and 415 as for `POST /waitlists/rooftop`.
- `DELETE /waitlists/rooftop/{token}`: takes the exit token. 200 `{ "status": "left" }`, whether the token is known or not.

Origins other than the configured ones get 403.

## Configuration

Read once at start by `src/config.ts`:

- `DATABASE_URL`, required.
- `CORS_ORIGINS`, required: comma-separated exact origins, no wildcard.
- `PORT`, default 8080.

At start, `src/main.ts` applies the migrations of `migrations/` to the database.

## Local work

- `yarn workspace @robusta/api db:up` starts Postgres 16 on `127.0.0.1:5442` (`docker-compose.yml`, database `robusta_build`); `db:down` stops it.
- `yarn workspace @robusta/api test` runs vitest.
- `yarn workspace @robusta/api check:types` runs `tsc`.

## Image

`docker build -f apps/api/Dockerfile .` from the repository root. The image runs `apps/api/src/main.ts` as user `node` on port 8080. The infrastructure repository builds and runs it on the machines; this repository publishes nothing.
