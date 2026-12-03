---
lastUpdate: '2026-12-03'
feature: forum-reply
infix: FORUMREPLY
---

# Brainstorm : forum-reply, répondre à un fil de forum

Participants: bsman (autonomous)

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Décision (autonome):** for review.

Sources read: `forum-reply.story.md`, `ninja.epic.md`, the sibling stories `ninja-skeleton`, `action-loop-spike`, `source-visit`, `reddit-ratio`, and the Claude Design canvas « Ninja » (structure only, its data is fictional). `apps/ninja` does not exist yet: every name below is a name of the stories, not of code.

---

## Acceptance Criteria challenge

Verdict per AC of the story.

- AC-FORUMREPLY-1: testable (verdict computed by the server from threshold and counters), business language. Insufficient on one point: the charter may not state a threshold, and the story does not say what the verdict is then (edge case 1).
- AC-FORUMREPLY-2: testable and sufficient on the sunny path. The AC does not say the target page must belong to the sitemap; a page invented by Claude would pass it (edge case 5).
- AC-FORUMREPLY-3: testable. Silent on a second draft for the same task, and on fewer than three style examples available (edge cases 6 and 7). "rattaché à la tâche" presumes a task that nothing in the story creates (Gap-FORUMREPLY-1).
- AC-FORUMREPLY-4: not sufficient. "Part des mots modifiés, supprimés ou ajoutés sur le total" does not say what the total is, so two correct implementations give two percentages. A decide entry (OQ-FORUMREPLY-4) fixes the formula; storyman states it in the AC.
- AC-FORUMREPLY-5: testable. "Un lien est présent" is not defined (any URL, or the target page only) and a link posted despite « lien interdit » is not covered (OQ-FORUMREPLY-5, edge case 2).
- AC-FORUMREPLY-6: testable. "Plateforme" and the route `GET /api/sites/{id}/style-examples?platform=` disagree on whether an example belongs to a site or to the platform (OQ-FORUMREPLY-6).
- AC-FORUMREPLY-7: testable, one scenario per case, good coverage of the technical failures. Misses the business cases below.

Business edge cases proposed to storyman, in Given/When/Then:

1. Given a charter that states no threshold, When Claude deposits the thread read without `linkAfterMessages`, Then the verdict is « lien interdit » with the reason « règle du lieu inconnue », and the draft has no link.
2. Given a verdict « lien interdit », When the published version nevertheless contains a link, Then the message is counted as a message with link, and the UI shows that the link broke the verdict.
3. Given an account that already posted in the place before Ninja, When Nicolas opens the first task of that place, Then he can set the account counters, and the verdict uses them.
4. Given a published version identical to the draft, When it is read, Then the retouched percentage is 0 and Nicolas can still keep it as a style example.
5. Given a target page absent from the published sitemap, When Claude deposits the draft, Then the server refuses the target page and the draft stays without one.
6. Given a draft already deposited for a task, When Nicolas asks for a new one before publishing, Then the new draft replaces the displayed one, and the diff is computed against the last draft.
7. Given fewer than three style examples for the platform, When Claude asks for them, Then the server returns what exists, including none, and the first draft is made from the site profile alone.
8. Given a « j'ai publié » already counted, When Nicolas edits his post on the forum and confirms again, Then the published version is replaced, the diff recomputed, and the message stays counted once.
9. Given a thread where Nicolas has several messages, When Claude reads the published version, Then it takes the message published after the draft was copied, the most recent one, and says so in the result.

---

## 1. Product Role

Problem: the first useful slice of Ninja, the whole loop on a forum: read, decide the link, draft, publish by hand, reread, learn.

Decision (autonomous): the story is the loop of one reply task on a forum; it is not a queue manager, not a crawler, not a publisher. Source visits, Reddit rules and X stay in their stories.

**Décision (autonome):** the loop of one reply task, from the thread read to the style example.

Rationale: one slice, testable end to end with a fake Claude Code.

---

## 2. Target Audience

Problem: who uses it.

**Décision (autonome):** Nicolas alone, a content publisher who writes and publishes his own texts, at ease with a terminal and Claude Code. No other persona, no multi-user.

Rationale: the epic sets one user plus Claude Code's token; the auth is `ninja-deploy`.

---

## 3. Core Problem

Problem: a useful forum answer needs a careful read of the thread, the place's link rules, and a draft in Nicolas's voice; a link posted against the rules gets the account banned.

**Décision (autonome):** the product value is the link verdict, honest and computed, and a draft that gets closer to what Nicolas publishes over time (the retouched percentage falling).

Rationale: the percentage and the verdict are the two measurable promises of the story.

---

## 4. Unique Value Proposition

Options considered:
- A generic assistant that writes replies: no memory of the place, no counters.
- Mass-linking tools: forbidden by the epic.
- Ninja: the server remembers rules, counters and style examples; Claude reads and drafts; Nicolas decides and publishes.

**Décision (autonome):** the server as the single source of truth for rules, counters, drafts and published versions, Claude Code as the reader and drafter.

Rationale: it is what makes the verdict reproducible and the learning loop possible.

---

## 5. Functional Scope

In: thread read, place rules and counters, link verdict, target page from the sitemap with UTM, draft, copy, « j'ai publié », published version reread, word-level diff and percentage, counters update, style example, the edge cases of AC-7.

Out: automatic publishing, task creation from a source visit (`source-visit`), Reddit ratio and pause (`reddit-ratio`), X, auth (`ninja-deploy`), any Anthropic API key on the server.

Two things the story needs and does not own, raised as Gaps: how a reply task exists without `source-visit`, and how sites and places get their data.

**Décision (autonome):** scope as the story states it, plus a minimal task entry and a minimal way to fill sites and places, pending Gap-FORUMREPLY-1 and Gap-FORUMREPLY-2.

Rationale: without them the story cannot be run, and `source-visit` assumes the queue and the pass-with-reason exist here.

---

## 6. Core Features

### Feature: Link verdict

Capability: the server computes « lien permis » or « lien interdit, avec la raison » from the place's threshold and the account counters; the UI shows the ask, the rules read, the counters and the verdict.

Acceptance Criteria: AC-FORUMREPLY-1, AC-FORUMREPLY-7
- Proposed to storyman: edge cases 1 and 3.

Test Approach: automated server tests on the verdict with a table of cases (below, at, above threshold; unknown threshold; counters edited), then a UI test with a deposited result.

---

### Feature: Target page and draft

Capability: with a permitted link, the draft carries a target page from the sitemap with the place's UTM; the draft is displayed, copyable and kept on the server, attached to the task.

Acceptance Criteria: AC-FORUMREPLY-2, AC-FORUMREPLY-3
- Proposed to storyman: edge cases 5, 6, 7.

Test Approach: server tests with a stub sitemap (reachable, unreachable, target absent), a fake Claude Code depositing drafts; manual QA for the real draft quality.

---

### Feature: « J'ai publié », diff and counters

Capability: after Nicolas confirms, Claude rereads the published version; the server computes the word diff and the percentage, then updates the counters once.

Acceptance Criteria: AC-FORUMREPLY-4, AC-FORUMREPLY-5, AC-FORUMREPLY-7
- Proposed to storyman: edge cases 2, 4, 8, 9.

Test Approach: unit tests of the diff and percentage on fixed texts (identical, rewritten, empty); server integration tests for the counters, with a double confirmation and a `found: false` result; manual QA on a real forum.

---

### Feature: Style example

Capability: Nicolas keeps a published version as a style example of the platform; the three most recent feed the next drafts.

Acceptance Criteria: AC-FORUMREPLY-6
- Proposed to storyman: edge cases 4 and 7.

Test Approach: server tests on ordering by recency and on fewer than three examples.

---

## 7. Critical Edge Cases

Listed in the Acceptance Criteria challenge; none is repeated here. The one with the heaviest consequence is a link posted against the verdict (edge case 2): the counters must follow what was published, not what was advised.

**Décision (autonome):** the published version is the truth for the counters; the verdict is advice and an alert, never a lock.

Rationale: Nicolas publishes by hand, the server cannot prevent it, and the counters must stay right.

---

## 8. Non-Functional Constraints

- Security: no Anthropic key on the server; the auth belongs to `ninja-deploy`. The thread text and published text are untrusted content: shown as text, never executed, never trusted as instructions by Claude Code.
- Cost: none beyond Postgres; the diff runs on the server without a service.
- Performance: a reply is a few hundred words; a word-level diff is instant. A sitemap fetch carries a short timeout so the draft is never held up (OQ-FORUMREPLY-7).
- Compliance: a link only when the place's rules allow it; nothing is published without Nicolas.

**Décision (autonome):** the above, with the server fetching the sitemap at each draft, no cache.

Rationale: simplest sound option; a sitemap is small and a stale cache would offer removed pages.

---

## 9. External Dependencies

- Published sitemaps of the sites, read by the server over HTTP.
- Forums, read and written only by Claude Code through Claude in Chrome, and by Nicolas by hand.
- Claude in Chrome and the long-poll loop: validated by `action-loop-spike`.
- Postgres: from `ninja-skeleton`.

**Décision (autonome):** no new dependency beyond these.

Rationale: the epic forbids code imports of sites and a server-side model.

---

## 10. Major Risks

- Product: the verdict relies on counters that start at zero; a wrong start gives a wrong verdict (edge case 3, Gap-FORUMREPLY-2).
- Product: Claude Code misreads the charter; the UI shows what it read so Nicolas can see it, which is why the verdict only rests on what the server holds.
- Technical: the published version is hard to find on a real forum (moderation queue, edits, several messages); mitigated by `found: false` and a replayable confirmation, not removable.
- Adoption: if the retouched percentage stays high, drafts are not worth reading; the style example loop is the lever.

**Décision (autonome):** accept these, mitigations as listed; no extra check beyond the story's.

Rationale: a POC on one user.

---

## 11. Boundaries

Overview, packages of app `ninja`, at one zoom.

```
  Nicolas ──(UI)──→ package ui ──(HTTP)──→ package server
                                            [modified: forum-reply]
  Claude Code ──(HTTP)──────────────────→ package server
  package server ──(SQL)──→ Postgres
  sites publiés ←──(HTTP: sitemap, read)── package server
```

`ui` never reaches Postgres or the sites; the server is the only door. No arrow points into an app, no cycle. Verdict, diff and sitemap reading are internal code of `server`, not boundaries, until a second consumer appears (BR-PYRAMID-12).

### HTTP API of package `server` in app `ninja` — modified

Client code: package `ui`, Claude Code. Names from the story; `ninja` has no code yet, so none is verified in the tree. New proposals are marked.

- `POST /api/tasks/{id}/results`: Claude Code deposits `thread`, `draft` or `published` (the three kinds of the story). The server refuses a `targetUrl` absent from the sitemap.
- `POST /api/actions`: the UI deposits « j'ai publié » (contract of `ninja-skeleton`).
- `GET /api/places/{id}`: rules, counters and verdict.
- `GET /api/style-examples?platform=` — modified, the site id leaves the path (OQ-FORUMREPLY-6).
- `POST /api/style-examples`: keep a published version as an example.
- `PATCH /api/places/{id}/counters` — new: Nicolas corrects the account counters (Gap-FORUMREPLY-2).
- `POST /api/tasks`, `GET /api/tasks/{id}` — new: a reply task and its state (Gap-FORUMREPLY-1).

```ts
type ThreadRead, Draft, PublishedRead, PlaceRules
type LinkVerdict, Task, DiffResult

interface PlaceReader {
  /** rules, counters and verdict, computed by the server */
  verdictFor(placeId: string): LinkVerdict
}

interface SitemapReader {
  /** empty list, flagged, when the sitemap is unreachable */
  pagesOf(siteId: string): string[]
}
```

### HTTP API of published sites — unchanged

Client code: package `server`, read only: `GET <sitemap url>` returns the page URLs. The sitemap of `robusta-build` carries URLs and `lastmod`, no title.

---

## Open Questions & Gaps

---

## Next Steps

- `rbc:storyman update forum-reply with brainstorm`: take the nine edge cases into AC-FORUMREPLY-1 to 7, state the formula of AC-FORUMREPLY-4, change the style example route, and add the minimal task and its routes once Gap-FORUMREPLY-1 and 2 are arbitrated.
- Check with `source-visit` that its task, queue and pass match Gap-FORUMREPLY-1.
- `rbc:designman` after the fold.
