---
lastUpdate: '2026-12-03'
feature: ninja-deploy
infix: NINJADEPLOY
---

# Brainstorm : ninja-deploy, deploy apps/ninja behind an authentication

Participants: bsman (autonomous)

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Décision (autonome):** for review.

Source: `features/ninja-epic/ninja-deploy/ninja-deploy.story.md`. Settled and not reopened: the story's decisions (one environment `prod`, on `robusta-machine`; one password from the server environment exchanged for an `HttpOnly` session cookie; a distinct Bearer token for Claude Code; both secrets changed by a redeploy) and the epic's (REST long-poll loop, one image, one origin). Reference code read: `apps/api/deploy/deploy.sh`, `machine.sh`, `deploy/env/prod.env`, `apps/api/api.archi.md`, `features/api-deploy/decisions-and-questions.md`. `apps/ninja` does not exist yet: its names come from the `ninja-skeleton` and `action-loop-spike` stories. No real deploy, no AWS write, no Terraform apply is part of this run or of the code of the story.

---

## Acceptance Criteria challenge

Verdict per AC (testable, sufficient, business language):

- AC-NINJADEPLOY-1: testable by the stubbed `aws`/`docker` of `apps/api/deploy/deploy.spec.ts` for the script; the real push and the container are Nicolas's proof. Sufficient except for one point: the proxy site must not replace the one of `api` (Gap-NINJADEPLOY-1). The container's own database and port are not named (OQ-NINJADEPLOY-2). Wording is partly technical (`ECR`, `proxy`), acceptable for the one user.
- AC-NINJADEPLOY-2: testable and the strongest AC. Two holes: "l'UI servie" needs the login page to load without the UI assets, otherwise the login page cannot render (OQ-NINJADEPLOY-5); and "équivalent de `/healthz`" is `GET /api/health` of `ninja-skeleton`, to be named (OQ-NINJADEPLOY-4).
- AC-NINJADEPLOY-3: testable. Silent on what the Bearer token may do on the UI routes, and on forging Nicolas's actions (see edge cases).
- AC-NINJADEPLOY-4: testable. Missing: session duration, and what happens to a session after a password change by redeploy (OQ-NINJADEPLOY-3).
- AC-NINJADEPLOY-5: testable (`config` unit tests, a grep of the image layers and of the `send-command` payload). Unnamed: the explicit setting that disables auth in development, and the guarantee that it cannot be honoured in production.
- AC-NINJADEPLOY-6: six cases and four behaviours in one AC; too wide to be one line of evidence. Proposed split to storyman: (a) refusals before any change, (b) rollback on a container that does not start, (c) tag already in the ECR, (d) long-poll across Caddy. The long-poll part is mostly proven by AC-ACTIONLOOP-4 (25 s hold, empty answer, same `after`); here only the pass through Caddy remains, a manual proof.

Business edge cases proposed to storyman:

- Given Claude Code's Bearer token, When it calls `POST /api/actions`, Then the action is accepted and recorded as coming from the API, not from Nicolas's session. Today Claude Code could post actions that look like Nicolas's.
- Given a wrong password entered repeatedly, When the attempts exceed the limit, Then the server answers 429 and ignores further attempts for a while, whatever the password.
- Given a deploy while Claude Code's long-poll is open, When the container is replaced, Then the `curl` ends in error, Claude Code relaunches it with its last `after`, and no action is lost or replayed.
- Given a new tag whose migrations were applied and whose container then fails, When the previous tag restarts, Then it runs on a schema one step ahead: the migrations must stay additive, and the story says so.
- Given the password changed and redeployed, When Nicolas's open session meets the new container, Then it is refused and he reconnects; an old cookie is never accepted.
- Given the password and the API token have the same value, When the server starts, Then it refuses to start, naming both variables.
- Given a secret of the SSM parameter absent or empty, When `machine.sh` reads it, Then the deploy stops before the old container is touched, not after.
- Given `prod` env file with auth disabled by the development setting, When the server starts in production, Then it refuses to start.

---

## 1. Product Role

**Problème:** The deploy and the auth are what turn Ninja from a laptop tool into a service reachable from the internet while it drives real forum and Reddit accounts.

**Decision (autonomous):** `ninja-deploy` is the deploy command of `apps/ninja` plus the auth gate of its server. It is not an identity system, not a multi-user feature, not a deploy pipeline in CI.

**Rationale:** one user and one token; anything more is the infra repo's or a later epic's.

---

## 2. Target Audience

**Décision (autonome):** Nicolas, as maintainer on his laptop with an SSO session, as user in a browser, and Claude Code as a headless client with a token. No other persona.

**Rationale:** the epic names them and no one else.

---

## 3. Core Problem

**Problème:** Using Ninja from anywhere without exposing an endpoint that drives accounts and holds drafts, with a deploy as cheap as `apps/api`'s.

**Décision (autonome):** two deliverables, kept apart: a deploy package copied from `apps/api` (differences named in Axis 11), and an auth gate in the server. The code is written by agents; the real deploy and its proof stay Nicolas's.

**Rationale:** the story states it; the gate is the only part with no precedent.

---

## 4. Unique Value Proposition

**Options considérées:**

- Reuse `apps/api/deploy` by copy and adapt: one more script, same shape, proven by its spec.
- A shared deploy module for `api` and `ninja`: removes duplication, but BR-PYRAMID-12 forbids a module before a second consumer is proven and the two scripts differ in a few names.

**Décision (autonome):** copy `deploy.sh`, `machine.sh`, `deploy.spec.ts` and `test-support.ts` into `apps/ninja/deploy` and adapt the names; no shared module.

**Rationale:** the simplest option that is sound; the duplication is acknowledged and becomes a refactor story when a third app deploys.

---

## 5. Functional Scope

In:

- `apps/ninja/deploy/deploy.sh prod`, `machine.sh`, `env/prod.env`, their spec.
- Auth gate in package `server`: login route and page, session cookie, Bearer token, 401 elsewhere, startup refusal on missing secrets, explicit development switch.
- README Deploy section and archi changes listed in the story.

Out:

- Any real deploy, ECR creation, SSM writing, DNS, Terraform (Nicolas's manual steps).
- A `recette` environment (the story drops it).
- Secret rotation without redeploy, multiple users, password reset, TLS handled by Caddy.

**Décision (autonome):** the scope above.

**Rationale:** it is the story's scope, with the manual steps outside the code.

---

## 6. Core Features

### Feature: deploy command for `prod`

**Capability:** `deploy.sh prod` checks the environment file, the clean tree, branch `main`, the SSO session, the ECR repository and the machine, builds `apps/ninja/Dockerfile` for `linux/arm64`, pushes the tag, then runs `machine.sh` through one `send-command`: pull, replace the `ninja` container, migrations at server start, site deposit, rollback.

**Acceptance Criteria:** AC-NINJADEPLOY-1, AC-NINJADEPLOY-6 (verdicts above)
- Proposed to storyman: Given a container that does not start after the replacement, When `machine.sh` rolls back, Then the previous tag answers again and the logs of the failed one are printed (split of AC-6, case b).
- Proposed to storyman: Given the SSM secrets missing or empty, When the deploy runs, Then it stops before the old container is touched.

**Test Approach:** the `api` approach, a spec running the scripts against stubbed `aws`, `docker`, `git`, `curl`, `robusta-proxy-site`; the real run is Nicolas's proof, after his manual steps.

---

### Feature: auth gate

**Capability:** every route answers 401 without a valid session cookie or Bearer token, except the health route and the login page and route. The password is exchanged for a signed `HttpOnly`, `Secure`, `SameSite=Strict` cookie. Bearer reaches `/api/*` only.

**Acceptance Criteria:** AC-NINJADEPLOY-2, AC-NINJADEPLOY-3, AC-NINJADEPLOY-4
- Proposed to storyman: Given the Bearer token, When it asks for `/` or a UI asset, Then 401: it opens no UI and no session.
- Proposed to storyman: Given repeated wrong passwords, When the limit is passed, Then 429 (see edge cases).

**Test Approach:** automated HTTP tests on `buildServer` with `inject`, one per route family and per credential kind (none, wrong, session, Bearer, expired session); a test that nothing is read or written on a 401 (spy on the pool).

---

### Feature: secrets and startup refusal

**Capability:** the server reads the password and the token from its environment; production without one refuses to start and names the variable; auth can be turned off locally by one named setting that production refuses.

**Acceptance Criteria:** AC-NINJADEPLOY-5
- Proposed to storyman: Given the development setting in production, When the server starts, Then it refuses to start.

**Test Approach:** unit tests on `loadConfig`; a spec asserting that `deploy.sh` never puts a secret in the `send-command` payload; `docker history` and a grep of the image by hand or in the spec.

---

## 7. Critical Edge Cases

Listed in the Acceptance Criteria challenge, not repeated. The two with the largest cost if missed: forging of Nicolas's actions by the Bearer token, and a rollback onto a schema one migration ahead.

**Décision (autonome):** both go to storyman as proposals; the Bearer-forging case is accepted as a trust choice (one user, one agent) with the origin recorded, not blocked.

**Rationale:** separating the two senders at the action level costs one column and gives a trace without a second permission model.

---

## 8. Non-Functional Constraints

- Security: constant-time comparison of password and token; secrets never in the image, the `send-command` payload, logs or the deploy output (the payload carries only the SSM name); cookie flags above; no CORS opened (one origin).
- Cost: none beyond the shared machine and one ECR repository.
- Performance: one user; the long-poll holds a connection 25 s (AC-ACTIONLOOP-4 and OQ-ACTIONLOOP-1), under the usual idle delays of proxies.
- Compliance: the proof of AC-2 is a request without credentials on every route family, read by hand once and automated in the server tests.

**Décision (autonome):** secrets live in an SSM `SecureString` read by `machine.sh` on the machine and handed to the container by `-e`, like `DATABASE_URL` in `api` (OQ-NINJADEPLOY-3 in Open Questions).

**Rationale:** the pattern already proven, with no secret leaving the machine.

---

## 9. External Dependencies

- AWS: ECR (`eu-west-3`, account 869935097969), SSM (parameters and `send-command`), EC2 `robusta-machine` tagged `Name`.
- Infra repository (outside this one, read-only here): `robusta-proxy-site`, Caddy, Hover DNS, the shared Postgres.
- `git`, `docker buildx`, `aws`, `jq` on the laptop; `aws`, `docker`, `curl`, `jq`, `flock` on the machine.
- `ninja-skeleton` (Dockerfile, packages `ui` and `server`) must be SUBMITTED.

**Décision (autonome):** no new dependency; the manual steps are named in the story and extended by the Gaps below.

**Rationale:** the deploy reuses everything `api` already proved.

---

## 10. Major Risks

- Overwriting the `api` site in Caddy if the proxy slug is shared (Gap-NINJADEPLOY-1). Highest risk, outside the repo.
- Port clash with `api` on `127.0.0.1:7317` (same gap).
- The shared Postgres: Ninja and `api` on one server, a wrong database name breaks one of them (OQ-NINJADEPLOY-2).
- Password guessed: a single password on the internet; mitigated by the throttle, the length checked at start and by the token being separate.
- Nicolas's cookie stolen: `HttpOnly`, `Secure`, `SameSite=Strict`, a short life.
- The first real deploy fails for a reason the stubs cannot show (infra state): accepted, it is the manual proof.

**Décision (autonome):** accept the risks above with the mitigations named; the first two become entries.

**Rationale:** only what lies outside the repository needs the human.

---

## 11. Boundaries

Boundaries of the story only; the epic and the story show the same overview, the blocks below add what the code shows.

```
  maintainer, laptop ──(CLI)──→ package deploy of app ninja [new]
                                    │ CLI (git, docker buildx, aws)
                                    ↓
                                ECR robusta-build/ninja [Dep 2]
                                    │ CLI (aws ssm send-command)
                                    ↓
                                machine.sh on robusta-machine
                                    │ CLI (docker, robusta-proxy-site)
                                    ↓
                                container ninja, 127.0.0.1:<port>

  Nicolas, browser ──(HTTP, cookie)──→ package server of app ninja [modified]
  Claude Code ──(HTTP, Bearer)──────→ package server of app ninja [modified]
```

### CLI API of package `deploy` in app `ninja` — new

Same contract as `apps/api/deploy/deploy.sh` (confirmed in the code): the arguments, exit codes and stdout below, one environment.

```
apps/ninja/deploy/deploy.sh prod
env      AWS_PROFILE (default 869935097969_AdministratorAccess), region eu-west-3
stdout   the deployed tag (12 characters of the sha of HEAD)
exit 0   deployed
exit 1   a step failed: ECR, machine, build, push, send-command, machine
exit 2   usage: environment, environment file, modified tree, branch (main), SSO
```

Differences from `api`, to name in `env/prod.env` and the scripts: repository `robusta-build/ninja`, container `ninja`, lock file of its own, Dockerfile `apps/ninja/Dockerfile`, `-e` of the two auth secrets besides `DATABASE_URL`, no `CORS_ORIGINS` (one origin). `prod.env` carries `MACHINE_TAG`, `SSM_PARAMETER` (database), `AUTH_SSM_PARAMETER` (secrets), `DOMAIN`, `REQUIRED_BRANCH`.

### HTTP API of package `server` in app `ninja` — modified

Client code: package `ui` (browser, cookie), Claude Code (Bearer).

```
POST /api/login        body { password }   200 + Set-Cookie | 401 | 429
GET  /login            the login page, no UI assets needed (a small page)
GET  /api/health       unauthenticated (route of ninja-skeleton)
every other route      401 without session cookie or Bearer token
Authorization: Bearer  accepted on /api/* only, never on / nor on login
```

Config read at start: `DATABASE_URL`, the password variable and the token variable (obligatory in production), the development switch (named by designman), `PORT`.

### library API of package `server` in app `ninja` — modified, sketch

```ts
type Credential = 'session' | 'token'

interface Authenticator {
  /** a session cookie or a Bearer header; none or invalid gives undefined */
  identify(request: unknown): Credential | undefined;
  /** constant-time, then a signed cookie; undefined on a wrong password */
  login(password: string): string | undefined;
}

loadConfig(env): ServerConfig // refuses a missing secret, names its variable
```

Names `Authenticator`, `Credential` are new and to be checked by designman against the code of `ninja-skeleton`, which does not exist yet; `buildServer` and `loadConfig` come from the `api` pattern. Direction: `deploy` depends on nothing in the image; `server` is called by `ui` and Claude Code; nothing depends on the app.

---

## Next Steps

- `rbc:storyman update ninja-deploy avec brainstorm`: fold the Gaps and the decisions, add the proposed edge cases (action origin, throttle, migrations additive, secrets absent before any change), split AC-NINJADEPLOY-6, add the Ninja database and the proxy slug to Nicolas's manual steps.
- Nicolas: check the proxy slug and port in the infra repository (Gap-NINJADEPLOY-1) before any deploy.
- designman after `ninja-skeleton` is SUBMITTED: names for `Authenticator`, the development switch, `prod.env`.
