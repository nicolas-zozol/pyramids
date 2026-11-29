---
lastUpdate: '2026-11-29'
feature: joinlist
infix: JOINLIST
---

# Brainstorm : joinlist, the Rooftop waiting list popup

Participants: bsman (autonomous)

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Decision (autonomous):** for review.

Source: `features/joinlist/joinlist.story.md`. Handoff: `features/copywriting/prompt-code-site-2026-11-22-soir.md`, section C (mock-only parts of C.3 left out).

---

## Acceptance Criteria challenge

The story has no `AC-JOINLIST-4`: numbering jumps from 3 to 5. Storyman renumbers or notes the hole on its next update (agent action, no entry).

- AC-JOINLIST-1: testable, sufficient on the sunny path. "Retrouve l'inscription en base" needs a real browser plus the API plus Postgres: the repo has no browser E2E tool today (`apps/robusta-build` runs vitest only). See OQ-JOINLIST-1.
- AC-JOINLIST-2: testable by direct API call. Cumulates four assertions (no list entry, no email, identical response, quarantine) and one negative (no address in logs). Split them in the design as separate tests. "Aucun email envoyé" refers to an email the story never sends: wording is a leftover, the check is trivially true today.
- AC-JOINLIST-3: testable on the prerendered HTML of each Locale. Sufficient.
- AC-JOINLIST-5: mostly manual (autofill, screen reader). Acceptable; the 360 px no-scroll check can be automated in the E2E browser.
- AC-JOINLIST-6: testable by network capture in the E2E run. "Aucun cookie" must include the API response (no `Set-Cookie`). Sufficient.
- AC-JOINLIST-7: the richest AC, in business language. One rule is ambiguous: "la même adresse envoyée deux fois n'a qu'une ligne" does not say whether `A@x.com` and `a@x.com` are the same address. Proposed below.
- AC-JOINLIST-8: testable by API. Silent on a visitor who left and subscribes again.

Missing business edge cases, proposed to storyman:

- Proposed to storyman: Given an address that left the list with its token, When the same address subscribes again, Then it is in the list with a new token, and the old token stays unknown (same response, nothing removed).
- Proposed to storyman: Given `Ada@Example.com` already in the list, When `ada@example.com ` (case, surrounding spaces) subscribes, Then there is still one row and the token is unchanged.
- Proposed to storyman: Given a honeypot submission carrying the address of a real subscriber, When the server processes it, Then the subscriber stays in the list, its token is untouched, and only the quarantine grows.
- Proposed to storyman: Given the visitor's browser without JavaScript (or before the page is interactive), When the visitor presses the popup button, Then nothing is sent and the address never appears in the URL.
- Proposed to storyman: Given the API is unreachable or answers 5xx, When the visitor sends a valid address, Then the popup stays open, the typed address is kept, and no thank-you screen shows.
- Proposed to storyman: Given a visitor who double-clicks the send button, When both requests reach the server, Then one row exists and the visitor sees one thank-you.
- Proposed to storyman: Given the same bot posting 10 000 filled honeypots, When the quarantine receives them, Then the list is untouched (the growth of the quarantine is the accepted cost of "no purge", see the risks).

---

## 1. Product Role

Problem: the Rooftop card button is a `mailto:` link (`waitingListHref` in `landing/HomeTop.tsx`, built in `landing/LandingPage.tsx`); it loses most visitors and collects nothing usable.

Decision (autonomous): the feature is a small collect-and-leave service for one list (Rooftop), a popup on the site and the first route set of a new `apps/api`. It is not a mailing tool, not a newsletter, not a CRM, and sends no email.

Rationale: the story asks for storage and exit only; the first email is a later story.

---

## 2. Target Audience

- Visitor of robusta.build, mostly from search, on mobile at 360 px as often as on desktop, in `en`, `fr` or `es`. Gives an address once, wants a clear way out.
- Robusta Build (the operator): wants a clean list and no spam load, with no daily moderation.
- Bots that fill every field of any form they meet.

Decision (autonomous): design for the visitor first (no friction, no captcha), for the operator second (clean list, quarantine to audit).

Rationale: friction costs real sign-ups while the list is small.

---

## 3. Core Problem

Problem: take a real address with zero friction, and keep generic bots out without a third party, a cookie or a captcha.

Options considered:
- Captcha or Turnstile: strongest, but a third-party script and friction; forbidden by the story.
- Honeypot plus server decision: free, invisible, stops form-filling bots only.
- Rate limit: stops volume, not content; later story.

Decision (autonomous): the honeypot, decided on the server, as the story states.

Rationale: right-sized for a list that nobody targets yet; the story names the limit honestly.

---

## 4. Unique Value Proposition

Decision (autonomous): the value is trust, not features: no tracker, no cookie, no third party, a leave route that never works from an address alone. It matches the site's tone and the copy of the popup ("one click to leave the list").

Rationale: a promise made on the board that the product must keep; the leave route exists, its visitor path does not yet (FIX-JOINLIST-2).

---

## 5. Functional Scope

In:
- Popup in the three Locales: form, thank-you screen, wrong-address state, honeypot field.
- `apps/api` with the signup and leave routes, CORS, Postgres storage, quarantine, local `docker-compose.yml`.
- `rb-tech.css` with the off-screen class.
- Texts: board English as-is, French and Spanish written, `[PRIVACY NOTICE]` linked to `/privacy`, `/fr/privacy`, `/es/privacy`; the bracketed double opt-in line of the done screen not shown; "one click to leave" kept.

Out: privacy page and visitor path to the leave route (FIX-JOINLIST-1 and 2), rate limit, MX check, disposable domains, double opt-in, any email, DNS, remote Postgres, Caddy, Terraform, `/analytics`.

Decision (autonomous): the scope above, unchanged from the story.

Rationale: every out item is a named story or a dependency outside the repository.

---

## 6. Core Features

### Feature: Popup signup

Capability: the Rooftop button opens the popup; a valid address is sent by fetch; the thank-you screen shows without a page change; a wrong address shows the field error state.

Acceptance Criteria: AC-JOINLIST-1, AC-JOINLIST-6, AC-JOINLIST-7 (from the story)
- Proposed to storyman: network failure, 5xx and double click (see the challenge section).

Test Approach: unit tests of the form states with vitest; one browser E2E run (real form, built site, API on local Postgres) that also records the network and the storage.

---

### Feature: Honeypot

Capability: a text field `website`, off-screen by a neutral class, ignored by humans, decided by the server only.

Acceptance Criteria: AC-JOINLIST-2, AC-JOINLIST-3, AC-JOINLIST-5 (from the story)
- Proposed to storyman: a honeypot submission with a real subscriber's address leaves the subscriber untouched.

Test Approach: HTML assertions per Locale on the prerendered pages (`check:source`-style spec), API integration tests for the filled and the absent field, manual autofill and screen reader pass.

---

### Feature: Leave the list

Capability: `DELETE /waitlists/rooftop/{token}` removes the address; unknown or used token answers the same.

Acceptance Criteria: AC-JOINLIST-8 (from the story)
- Proposed to storyman: re-subscription after leaving gets a new token.

Test Approach: API integration tests against Postgres (docker-compose): known, used, unknown token, no route taking an address.

---

### Feature: Quarantine

Capability: every rejected submission is stored apart from the list with date, address and the decoy content; never purged; no address in logs.

Acceptance Criteria: AC-JOINLIST-2 (from the story)

Test Approach: API integration test reading the quarantine table; log capture asserting the address is absent.

---

## 7. Critical Edge Cases

The cases are listed in the challenge section. Two need a decision here.

Problem: the same address in different case or with spaces.

Decision (autonomous): the address is trimmed and lowercased before the uniqueness check.

Rationale: mail providers treat the domain case-insensitively and nearly all treat the local part so; one row per mailbox is what the story means.

Problem: the form submitted before the page is interactive, or without JavaScript, would default to a native submission and put the address in the URL.

Decision (autonomous): the native submission is neutralised (no GET with the address); without JavaScript the form sends nothing, as the story says.

Rationale: an address in a URL ends up in logs and history, against the "no address in logs" rule.

---

## 8. Non-Functional Constraints

- Security: server-side decision, a token that cannot be guessed, CORS closed to everything but `https://robusta.build` in prod, a body size limit on the routes, no address in logs.
- Privacy: no third party, no cookie, quarantine keeps personal data forever (decided in the story, published by FIX-JOINLIST-1).
- Cost: one small Node process and one database on existing machines.
- Performance: one insert per request; the thank-you screen must not wait on anything else.
- Accessibility: the decoy never reaches keyboard or screen reader; the popup keeps focus rules of the board.

Decision (autonomous): these constraints, with the body size limit added.

Rationale: a public unauthenticated endpoint without a body limit is an easy memory abuse, and the limit costs nothing.

---

## 9. External Dependencies

- Dep 1 to 3 of the story (DNS, remote Postgres base and role, shared Caddy): outside the run, the code assumes them.
- Local: Postgres from `docker-compose.yml` in `apps/api`.
- Claude Design canvas boards: the markup source, already in `rb-compound.css`.
- The API base URL per environment (local, recette, prod) is needed by the site build.

Decision (autonomous): the API base URL is a build-time setting of `apps/robusta-build`, read in one place, not hard-coded in the popup; the recette CORS list is exact origins, no wildcard.

Rationale: a wildcard on Netlify previews lets any site of that host call the API.

---

## 10. Major Risks

- Addresses of third parties get signed up by anyone (no double opt-in): accepted by the story; the leave token is the remedy once delivered.
- The popup promises "one click to leave" while no email carries the token yet: the promise has no visitor path until FIX-JOINLIST-2. Already tracked, not a new entry.
- Unbounded quarantine under a flood, and no rate limit: disk growth is the price of "no purge". Accepted while the site is unknown; a later story.
- Real-looking junk addresses pass the honeypot: expected, see the story's limit.
- Identical responses hide a front regression: only the E2E of AC-JOINLIST-1 catches it, so it must run before every release of the popup.
- A new workspace touches `yarn.lock`: one batch at a time.

Decision (autonomous): accept the above, no mitigation in this story.

Rationale: each is named in the story or in a related story.

---

## 11. Boundaries

```
  visitor ──→ app robusta-build [modified] ──HTTP──→ app api [new]
                                                       │ SQL
                                                       ↓
                                          Postgres (outside the repo,
                                          docker-compose.yml locally)
```

Dependencies go one way, from site to API to database; nothing depends on an app.

Existing names: `HomeTop` (prop `waitingListHref`), `LandingPage`, `seopyramids.config.ts` (`waitingListLabel`, `waitingListSubject`), `rb-compound.css`. `waitingListSubject` and the `mailto:` link of the Rooftop card go away.

### HTTP API of app `api` — new

```
POST /waitlists/rooftop
body    { email, website }          // website: the decoy
200     recorded; decoy filled or absent: same status, same body
422     invalid address, decoy empty
403     origin refused by CORS

DELETE /waitlists/rooftop/{token}   // leave the list
200     address removed, or unknown token: same status, same body
```

### library API of package `waitlist` in app `robusta-build` — new

Client code: the popup of `HomeTop`.

```ts
type WaitlistResult = "joined" | "wrong-address" | "failed"

interface WaitlistClient {
  /** sends email and decoy as typed; never reads the decoy */
  join(email: string, website: string): Promise<WaitlistResult>
}
```

### Static API of app `robusta-build` — modified

`rb-tech.css`: one class off-screen, loaded after `rb-compound.css`, no visible effect. `seopyramids.config.ts`: popup texts and decoy label in `en`, `fr`, `es`.

Decision (autonomous): the three blocks above; the API app owns signup, leave, quarantine and CORS; the site owns the form and the base URL.

Rationale: the site never learns anything but the three results.

---

## Open Questions & Gaps

---

## Next Steps

- `rb-compound:storyman update joinlist avec brainstorm`: fold the edge cases above, renumber the AC (the hole at 4), drop the "no email sent" leftover or keep it explicitly, absorb the resolved entries, then delete them from this brainstorm.
- `rb-compound:designman joinlist`: deepen the `waitlist` package and the HTTP API, the table layout (list, quarantine), the token generation, the CORS list per environment.
- Arbitrate Gap-JOINLIST-1 and OQ-JOINLIST-2 before the design.
- Ask Claude Design for the failure state of the popup once Gap-JOINLIST-1 is resolved.
