---
lastUpdate: '2026-11-30'
feature: api-deploy
infix: APIDEPLOY
---

# Brainstorm : api-deploy, one command to deploy the api app to an environment machine

Participants: bsman (autonomous)

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Décision (autonome):** for review.

Source: `features/api-deploy/api-deploy.story.md`. Settled and not reopened: the story's Décisions (deployment lives in this repository, `DATABASE_URL` built on the machine, recette only in this story, exact-origin list for recette, sha tag with a clean tree). Names come from the infra repository (read-only): ECR `robusta-build/api`, SSM `/robusta-build-recette/postgres` and `/robusta-build/postgres`, machine tags `robusta-recette-machine` and `robusta-machine`, slug `robusta-build`, port `127.0.0.1:7317:8080`.

---

## Acceptance Criteria challenge

- AC-APIDEPLOY-1: testable and in business language. Contradiction with AC-5: "un tag neuf" is false when the commit was already published (AC-5 reuses the published image). Proposed to storyman: say "le tag du commit". Also missing: the command deploys whatever commit is checked out, on any branch; recette from a feature branch is the normal case, `prod` from a branch other than `main` is the risk (see edge cases).
- AC-APIDEPLOY-2: sufficient, but "ni dans un journal" only holds if the machine script never traces its commands (no `set -x`) and the command output is never echoed with the expanded URL. The password is unavoidably in the container environment (visible to root through `docker inspect`); the AC should say "ni dans l'image, ni dans un paramètre, ni dans une sortie", and leave the container environment out of scope.
- AC-APIDEPLOY-3: testable on the machine, not before the DNS record (Gap-APIDEPLOY-3). "Réessayé" has no bound: proposed to storyman, a retry of exit 3 is bounded (5 tries, 10 s apart).
- AC-APIDEPLOY-4: testable with `curl -H 'Origin: ...'`. Edge case: the API only answers 403 to a request that carries an `Origin` header; a request without one passes. The AC reads "tout navigateur", which is right; the proof must always send an `Origin`.
- AC-APIDEPLOY-5: testable. Missing: a rerun after a push that failed halfway; ECR tags are immutable, so the test "does the tag exist" before building is the whole answer. Proposed to storyman: Given the tag exists in ECR, When the command is rerun, Then it builds nothing and pushes nothing.
- AC-APIDEPLOY-6: a list of seven causes plus a guarantee in the same sentence; the guarantee ("l'ancienne version répond") is the costly part, challenged in section 8 and OQ-APIDEPLOY-4. Not testable as one criterion: proposed to storyman, split in two ACs, causes named (before any change on the machine) and previous version kept (after launch). "Une base pas prête" has no separate detector: the app applies its migrations at start and exits when the base refuses it, so the case is "an image that does not start" with the container logs as the cause; proposed to merge both.
- AC-APIDEPLOY-7: testable in part. The routing proof through the Caddy cannot succeed before the DNS record (Gap-APIDEPLOY-3).

Business edge cases proposed to storyman:

- Given the working tree is clean but `HEAD` is on no pushed branch, When the maintainer deploys `recette`, Then the command deploys it (the tag is the sha; recette is a test environment).
- Given the maintainer asks for `prod` from a branch other than `main`, When the command runs, Then it stops with exit 2 (cheap guard; prod is out of this story's deployment but the command serves it).
- Given two maintainers deploy the same environment at once, When the second starts, Then both read the same final state: the command is idempotent per tag, no lock (single maintainer today).
- Given the machine reboots, When Docker restarts, Then the container comes back (`--restart unless-stopped`); without it the API disappears silently after a reboot.
- Given the Netlify preview origin is not yet in the recette list, When the preview calls the API, Then it receives 403 (AC-4, the decision of OQ-APIDEPLOY-1 of the story): the README says so.

---

## 1. Product Role

Problem: the `api` image has no way to reach a machine; the site on recette has no API to call.

Décision (autonome): a deployment script of the app, run from the laptop. It is not a CI pipeline, not an orchestrator, not a rollback tool.

Rationale: the story asks for one command; one maintainer.

---

## 2. Target Audience

Décision (autonome): the maintainer alone, on a darwin arm64 laptop with Docker buildx and the AWS CLI v2, SSO session open.

Rationale: checked facts of the day; `--platform linux/arm64` is native on the laptop and on both machines (t4g), no emulation. The flag stays explicit so another laptop still builds the right image, only slower.

---

## 3. Core Problem

Problem: build, publish, run, route and migrate the api on a machine without a pipeline.

Décision (autonome): the maintainer-visible problem is "run one command, see a tag, the API answers". Everything else is hidden in the command.

Rationale: the story's goal.

---

## 4. Unique Value Proposition

Options considered:
- Option A: the infrastructure repository builds and runs (the joinlist D3). Set aside by the story: the project owns its deployment.
- Option B: a GitHub Actions pipeline. Heavier, needs OIDC and a runner; no gain for one maintainer.
- Option C: a script in the app, `docker buildx` then `aws ssm send-command`. No server, no key on the machine (SSM), no extra tool.

Décision (autonome): option C.

Rationale: the lightest flow that stays sound; SSM needs no inbound port or SSH key.

---

## 5. Functional Scope

In: environment argument, clean-tree and session checks, build and push, remote pull and run, `DATABASE_URL` on the machine, Caddy site deposit, CORS origin list per environment, the tag printed, the proof of recette.

Out: production deployment (the command accepts `prod`, the story never runs it), DNS, the ECR repository, SSM parameter, machine role (Dep 1 to 3, infra repository), rollback command, blue/green, health dashboards, a CI pipeline, a lock between maintainers.

Décision (autonome): as above.

Rationale: each "out" is either in the infra repository or a cost the single-maintainer recette does not repay.

---

## 6. Core Features

The whole flow is one script and one SSM command. The machine does everything after the push:

```
laptop                                           machine of the env
  1 check env, clean tree, SSO session
  2 resolve the tag = short sha
  3 ECR has the tag? no: buildx --push
  4 send-command (one, base64 payload) ───────────→ 5 ECR login, docker pull
                                                    6 read SSM, build DATABASE_URL
                                                    7 replace the container
                                                    8 wait: the port answers
                                                    9 robusta-proxy-site put
  10 poll the invocation, print stdout/stderr ←─────┘
  11 print the tag
```

Exit codes follow the story's CLI: 0 deployed, 1 a step failed with its cause, 2 usage (unknown env, dirty tree, session absent).

### Feature: Deploy command

Capability: steps 1 to 11 for `recette` or `prod`.

Acceptance Criteria: AC-APIDEPLOY-1, 2, 5, 6 (verdicts above).

Test Approach: a shell test with `aws` and `docker` replaced by stubs on the `PATH`: unknown env stops before any `aws` call, dirty tree stops before the build, existing tag skips build and push, the password never appears in the arguments given to the `aws` stub. Real run on recette as the final proof.

---

### Feature: Site deposit

Capability: step 9, the site file with the domain of the environment, retried on exit 3 only, inside the machine script.

Acceptance Criteria: AC-APIDEPLOY-3.

Test Approach: stub `robusta-proxy-site` returning 3 then 0, then 1, then 2, then 127; check retry count and the cause printed.

---

### Feature: Environment configuration

Capability: per environment, the machine tag, the SSM parameter, the domain and the `CORS_ORIGINS` list, in one file each, in the app folder.

Acceptance Criteria: AC-APIDEPLOY-4.

Test Approach: unit check that no `*` appears in a list; the app already rejects a wildcard at start. On recette, `curl -H 'Origin: <allowed>'` and `<refused>` (403).

---

### Feature: Recette proof

Capability: after the deploy, the container runs, a `POST /waitlists/rooftop/leave` reaches the app, a refused `Origin` gets 403.

Acceptance Criteria: AC-APIDEPLOY-7, Gap-APIDEPLOY-3.

Test Approach: curl executed on the machine through SSM (the container port, then the Caddy when the DNS exists). The migrations are proved by the route working: the leave route needs the table.

---

## 7. Critical Edge Cases

See the Acceptance Criteria challenge. Two more:

- ECR repository absent (Dep 1, true today): the command stops at step 3 with "repository robusta-build/api absent", before any build. This is the first thing the command meets today.
- Command `robusta-proxy-site` absent (127): the container stays up, the site file is not deposited, the command exits 1 naming the association `robusta-<env>-proxy`. The API runs but unrouted; acceptable, the cause is named.

Décision (autonome): both above are checks of the command, no extra AC.

Rationale: AC-6 already lists them.

---

## 8. Non-Functional Constraints

Challenge of AC-APIDEPLOY-6, "un échec après le lancement laisse l'ancienne version répondre", on a single fixed port 7317.

Problem: the port is fixed and registered once per machine (`127.0.0.1:7317`, slug `robusta-build`). Two containers cannot both publish it. Keeping the old version answering while the new one starts means a second port (7318), a Caddy site file edited to switch the upstream, a health check before the switch, and cleanup of the old one. That is a blue/green mechanism: a port outside the infra registry, a Caddy reload per deploy, two states to reason about. It is the heaviest part of the script, for an environment with one maintainer and no user.

Options considered:
- Option A: blue/green on 7317/7318. Zero downtime; touches the shared port registry owned by the infra repository, and Caddy is rewritten twice per deploy.
- Option B: replace in place, no guarantee. Lightest; a failed start leaves nothing running.
- Option C: ordered steps, so every failure before the replacement leaves the old container running: pull first, SSM read second, only then `docker rm` and `docker run`. After the replacement, if the new container does not answer, restart the previous image (its tag read with `docker inspect` before the removal) and exit 1. Downtime of a few seconds, only on a start failure.

Décision (autonome): option C.

Rationale: pull, SSM and configuration failures are the real majority and cost nothing to cover; the restart of the previous tag covers the rest in a few lines, with no second port.

The AC is reworded accordingly (OQ-APIDEPLOY-4).

Other constraints:
- Security: SSM `send-command` parameters carry no secret; the machine reads the parameter by its role; no `set -x`.
- Cost: nothing recurring; ECR keeps every tag (a lifecycle rule belongs to the infra repository, not this story).
- Performance: build on the laptop; a layer cache keeps a rerun fast.

---

## 9. External Dependencies

- Dep 1 (ECR repository absent): blocks IMPLEMENTED. The code and the stubbed tests proceed without it.
- Dep 2 (DNS record absent): limits the proof, see Gap-APIDEPLOY-3.
- Dep 3 (SSM parameter, proxy association, machine role): not verifiable from here; the first real run tells. The machine must carry the AWS CLI and Docker for the pull; the command names a missing one as a cause.

Décision (autonome): implement and test with stubs now; the real run waits for Dep 1.

Rationale: nothing else blocks the code.

---

## 10. Major Risks

- A deploy of a stale commit: mitigated by the tag printed and the clean-tree rule.
- A secret in an SSM output: the command prints only stdout and stderr of a script that never echoes the URL.
- Dep 1 slips: the command exists and is stub-tested, nothing is proved on recette; reported as such.
- Prod reached by a typo: the environment argument is a closed set, `prod` must be written in full.

Décision (autonome): accept; no extra mechanism.

Rationale: single maintainer, recette only.

---

## 11. Boundaries

```
  portable ──CLI──→ deploy [new] ──library──→ AWS (ECR, SSM)
                       │ SSM send-command
                       ↓
                  machine ──CLI──→ robusta-proxy-site (infra) ──→ Caddy
                     └──→ container api (unchanged HTTP API)
```

### CLI API of app `api` — new

Client code: the maintainer, on the laptop. Lightest placement: a script `apps/api/deploy/deploy.sh`, with one environment file per environment (machine tag, parameter, domain, `CORS_ORIGINS`), and a machine-side script sent by the command.

```
deploy.sh <recette|prod>
exit 0   deployed, tag printed on stdout
exit 1   a step failed, cause named on stderr
exit 2   usage: unknown environment, dirty tree, absent session
```

Existing names: `Dockerfile` and `Dockerfile.dockerignore` of `apps/api`, built from the repository root; `PORT`, `DATABASE_URL`, `CORS_ORIGINS` read by `src/config.ts`. Nothing new in the HTTP API. The command depends on the infra repository's names only, never on its code (`robusta-proxy-site` is called by name on the machine). Nothing depends on the script.

---

## Open Questions & Gaps


## Next Steps

- `rb-compound:storyman update api-deploy avec brainstorm`: fold OQ-APIDEPLOY-4 and Gap-APIDEPLOY-3 once arbitrated; split AC-6 in two; reword AC-1 "tag du commit"; bound the retry of AC-3; add the edge cases above (guard on `prod` from a branch other than `main`, container restart after a reboot).
- Then `designman api-deploy`: environment file format, the machine script, the stub-based test.
- Dep 1 and Dep 2 stay with Nicolas; the code does not wait for them, the real proof does.
