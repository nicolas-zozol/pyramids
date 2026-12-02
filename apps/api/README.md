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

`docker build -f apps/api/Dockerfile .` from the repository root. The image runs `apps/api/src/main.ts` as user `node` on port 8080.

## Deploy

`apps/api/deploy/deploy.sh <recette|prod>`, from the laptop, builds the commit, pushes it to the ECR `robusta-build/api` (account 869935097969, `eu-west-3`, `linux/arm64`) under the short sha of HEAD, then replaces the `api` container of the environment's machine through one `aws ssm send-command`. The exit codes are in the script header.

- Session: `aws sso login --profile 869935097969_AdministratorAccess`, unless `AWS_PROFILE` names another profile.
- Environments: `apps/api/deploy/env/recette.env` and `prod.env` (machine tag, SSM parameter, domain, `CORS_ORIGINS`, and `REQUIRED_BRANCH` for prod, which deploys from `main` only).
- Recette `CORS_ORIGINS`: `https://epic-robusta-v2--robusta-build.netlify.app,http://localhost:5173`, the second for the dev server of the site. Besides exact `https://` origins, `deploy.sh` accepts `http://localhost:<port>` only.
- Prod `CORS_ORIGINS`: `https://www.robusta.build,https://robusta.build`.
- A deploy preview: add `https://deploy-preview-<n>--robusta-build.netlify.app` to the recette `CORS_ORIGINS`, then run `deploy.sh recette`.
- Each origin is exact, `https` and without wildcard; the script rejects anything else.
- A tag already in the ECR is redeployed without build or push.
- When the new container fails after its replacement, the previous image is started again and the logs are printed.
