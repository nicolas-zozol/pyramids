---
lastUpdate: '2026-11-30'
feature: leavelist
infix: LEAVELIST
---

# Brainstorm : leavelist, leaving the Rooftop waiting list and the privacy page

Participants: bsman (autonomous)

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Decision (autonomous):** for review.

Source: `features/leavelist/leavelist.story.md`. Settled and not reopened: the arbitrations of `features/joinlist/joinlist.fix.md` (2026-11-30), OQ-LEAVELIST-1 (token route and column untouched) and OQ-LEAVELIST-2 (address kept until the visitor leaves or the Rooftop opening message is sent).

---

## Acceptance Criteria challenge

- AC-LEAVELIST-1: testable, sufficient. The end-to-end test reuses `apps/robusta-build/e2e/waitlist.spec.ts` and its `static-server.mjs`. "Retrouve absente de la base" needs the address inserted first through the real popup or a fixture; the AC does not say which. Design choice, no entry.
- AC-LEAVELIST-2: testable by direct API call, but it carries five assertions (status, body, displayed confirmation, nothing else removed, no address in logs). Split them into separate tests. "Confirmation affichée" is testable only for the three Locales one by one.
- AC-LEAVELIST-3: testable. "Comme la popup" is a reference to joinlist: sufficient while the popup keeps its behaviour. The three results `left`, `wrong-address`, `failed` map one to one to the three displays.
- AC-LEAVELIST-4: testable on the built HTML of each Locale. The "no external script" check already exists for BR-ROBUSTA-2. Does not say whether the leave page is indexable: see OQ-LEAVELIST-3.
- AC-LEAVELIST-5: partly manual (the text says what is stored, why, how long), partly automatic (no person's name, `.sk-article` present, no new line in `rb-compound.css`). "Pour chaque catégorie" is not enumerated: the categories are the list entry, the exit token, the trapped submissions. Proposed below.
- AC-LEAVELIST-6: testable. It bundles four checks (tests, build, empty `EXPECTED_PAGES`, a prompt file); fine as a done gate. `scripts/check-seo.spec.ts` currently asserts the three `/privacy` paths: the test changes with the constant.
- AC-LEAVELIST-7: business language, rich. The second clause (re-subscribing after leaving) is testable only through the API or the end-to-end run.

Missing business edge cases, proposed to storyman:

- Proposed to storyman: Given an address that sits only in the quarantine (its submission was trapped by the decoy), When it is typed on the leave page, Then the confirmation is the same as for a removed address and the quarantine row is still there.
- Proposed to storyman: Given an address inscribed as `Ann@Example.com`, When someone types `  ann@example.com `, Then the entry is removed (case and spaces, already in AC-LEAVELIST-2 for the unknown case, not for the matching one).
- Proposed to storyman: Given a subscriber whose address a third party removed, When the Rooftop opening message is later sent, Then that subscriber does not receive it, and the privacy page says that anyone can remove an address.
- Proposed to storyman: Given the Rooftop opening message was sent and the list deleted (OQ-LEAVELIST-2), When a former subscriber types their address on the leave page, Then they get the same confirmation as for an unknown address.
- Proposed to storyman: Given a visitor who reads the privacy page, When they want something the leave page does not offer (see the quarantine, ask its deletion), Then the page gives the contact address from `use-contact-email`.
- Proposed to storyman: Given the leave page and the API answering slowly for a known address and fast for an unknown one, When both are sent, Then nothing visible lets the visitor tell them apart (same displayed text; response time left to design).

---

## 1. Product Role

**Problem:** The popup note promises that a subscriber can leave and points to a privacy page. Neither exists, so the popup cannot go live.

**Decision (autonomous):** The feature is the promise kept: one leave page and one privacy page, per Locale. It is not an account area, not an unsubscribe link in emails, not a preference center.

**Rationale:** The story's Dep 2 ties the popup release to these two pages and nothing else.

---

## 2. Target Audience

**Problem:** Who lands on these pages.

**Decision (autonomous):** Two visitors: a subscriber who types their own address (reaches the page from the popup note or a future email), and a reader who checks what is stored before subscribing. A third party typing someone else's address is accepted by the arbitration, not designed for.

**Rationale:** Both need one short page, no account, no JavaScript beyond the form.

---

## 3. Core Problem

**Problem:** Leaving the list has no path: the exit token is never sent, since joinlist sends no email.

**Options considered:**
- Option A: send the token by email at join — rejected by the arbitrations (emails out of scope).
- Option B: leave by typing the address — chosen by Nicolas, 2026-11-30.

**Decision (autonomous):** Option B, as settled.

**Rationale:** It is the only path that works without an email.

---

## 4. Unique Value Proposition

**Decision (autonomous):** The honest privacy page is the value: it states in plain words what is kept forever (trapped submissions with date, address and decoy content) and what is not. A privacy page that hides the quarantine would contradict the popup promise.

**Rationale:** The site names Robusta Build and nothing else; trust rests on the page being exact.

---

## 5. Functional Scope

In: `POST /waitlists/rooftop/leave` on app `api`; `leave` in the `waitlist` client of the site; `/leave` and `/privacy` in `en`, `fr`, `es`; the text in `seopyramids.config.ts`; `EXPECTED_PAGES` emptied; the design prompt file.

Out: emails, rate limit, double opt-in, popup copy, the token route and column (OQ-LEAVELIST-1), the purge of the quarantine, the purge after the opening message (a later story, OQ-LEAVELIST-2).

**Decision (autonomous):** Scope as the story states it.

**Rationale:** Nothing to add; each exclusion is already settled.

---

## 6. Core Features

### Feature: Leave by address

**Capability:** The visitor types an address on the leave page of their Locale; the API removes it from the Rooftop list and the page confirms, the same way whether the address was there or not.

**Acceptance Criteria:** AC-LEAVELIST-1, AC-LEAVELIST-2, AC-LEAVELIST-3, AC-LEAVELIST-7
- Proposed to storyman: the quarantine-only and mixed-case cases above.

**Test Approach:** API integration tests on the local Postgres (same response for known, unknown, removed, differently typed); client unit tests for the three results; one Playwright run through the real form per the story.

---

### Feature: Leave page in three Locales

**Capability:** Static pages `/leave`, `/fr/leave`, `/es/leave`, no cookie, no external script, linked from the privacy page.

**Acceptance Criteria:** AC-LEAVELIST-3, AC-LEAVELIST-4

**Test Approach:** Build-time checks on the prerendered HTML (`check:source`, `check-seo`), component test for the retry line.

---

### Feature: Privacy page

**Capability:** One article per Locale in the `.sk-article` column: what is stored (list entry, trapped submissions), why, how long for each category, how to leave, contact.

**Acceptance Criteria:** AC-LEAVELIST-5, AC-LEAVELIST-6
- Proposed to storyman: the categories enumerated, and the sentence that anyone can remove an address.

**Test Approach:** Built-HTML assertions on the three pages (no person name, `.sk-article`, contact link from `use-contact-email`); manual read of the three texts by their owner.

---

## 7. Critical Edge Cases

See the proposals of the AC challenge. The one that costs most to get wrong is the privacy text: it engages Robusta Build on retention.

**Decision (autonomous):** The privacy text states retention exactly as the arbitrations fix it: list entry until the visitor leaves or the Rooftop opening message is sent; trapped submissions forever. No promise beyond.

**Rationale:** A promise the system cannot keep today (a purge) is worse than a long retention stated plainly.

---

## 8. Non-Functional Constraints

- Privacy: no address in the API logs on the leave route, same as join (AC-LEAVELIST-2); no cookie; no external script (BR-ROBUSTA-2).
- Security: the route keeps the guards of `POST /waitlists/rooftop` (origin check 403, body size 413, content type 415, malformed body 400). No rate limit, accepted out of scope.
- Cost and performance: one indexed delete on a small table; static pages.
- Style: design system tokens only, no new CSS in `rb-compound.css` (BR-PYRAMID-6).

**Decision (autonomous):** Reuse the join route's guards and logging rules unchanged.

**Rationale:** Same exposure, same surface; no new behaviour to defend.

---

## 9. External Dependencies

- App `api` redeployed with the new route before the site goes live (Dep 1, `apps/api/deploy/deploy.sh` of the api-deploy story).
- Postgres, Playwright, Netlify: already in place.
- Claude Design: a handoff prompt is written, never sent.

**Decision (autonomous):** No new dependency.

**Rationale:** Everything the feature uses exists since joinlist.

---

## 10. Major Risks

- A third party empties the list by typing addresses: accepted, and the list is small. Rate limit is a later story.
- Site live before the API route: the leave form fails and shows the retry line while the popup promises an exit. Mitigated by Dep 1 order; the end-to-end run cannot catch an environment mismatch.
- Privacy text and behaviour drift: the page says quarantine is kept forever; any later purge must change the page in the same story.
- Three Locale texts of a legal flavour written by an agent: a human reads them before release.

**Decision (autonomous):** Accept the first risk as arbitrated; enforce the deploy order in the story's Dependencies.

**Rationale:** The other risks are order and review, not design.

---

## 11. Boundaries

Real names found in the code: `Waitlist` with `join` and `leave(token)` in package `waitlist` of app `api`; `buildServer` in package `http`; `WaitlistClient`, `createWaitlistClient`, `waitlistClient`, `WaitlistResult` in package `waitlist` of app `robusta-build`; `use-contact-email` in `src/components`.

```
  visiteur ──→ app robusta-build [modified] ──HTTP──→ app api [modified]
                 pages leave, privacy                    │ SQL
                                                         ↓
                                                   Postgres
                                                   (waitlist_entry)
```

Dependencies go one way, from the site to the API; nothing depends on an app.

### HTTP API of app `api` — modified

```
POST /waitlists/rooftop/leave   body { "email" }
200 same status and body for removed, unknown, already removed
422 invalid address
403 413 415 400 as POST /waitlists/rooftop
```

### library API of package `waitlist` in app `api` — modified

```ts
interface Waitlist {
  /** existing: by token, untouched */
  leave(token: string): Promise<void>;
  /** new: removes the entry of an address, normalised; unknown is not an error */
  leaveByAddress(email: string): Promise<LeaveOutcome>;
}
```

The story's Boundaries omit this block; its method name and its outcome type are the design's choice.

### library API of package `waitlist` in app `robusta-build` — modified

```ts
type LeaveResult = "left" | "wrong-address" | "failed"

interface WaitlistClient {
  /** new, beside the existing join */
  leave(email: string): Promise<LeaveResult>;
}
```

The existing result type is `WaitlistResult`; whether `LeaveResult` stays separate is the design's choice.

### Static API of app `robusta-build` — modified

Six pages, `leave` and `privacy` in the three Locales; text in `seopyramids.config.ts`; `EXPECTED_PAGES` emptied in `scripts/check-seo.mjs`, and its spec updated.

**Decision (autonomous):** Boundaries as the story draws them, plus the missing block for package `waitlist` of app `api`.

**Rationale:** The route needs a function of the domain package behind it; the HTTP package stays thin.

---

## Open Questions & Gaps

---

## Next Steps

- `rb-compound:storyman update leavelist avec brainstorm`: fold OQ-LEAVELIST-1 and OQ-LEAVELIST-2 into the body, add the six proposed edge cases, add the `waitlist` block of app `api`, delete the entries.
- `rb-compound:designman leavelist`: leave route and its normalisation, the `leaveByAddress` name, the end-to-end fixture, the three privacy texts.
- Agent actions, no entry: update `check-seo.spec.ts` with the emptied constant; list the Documentation updates of the story at submit.
