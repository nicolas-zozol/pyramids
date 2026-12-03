# Questions et décisions : ninja-epic

**Date :** 2026-12-03
**Branche :** feat/ninja, à `7c5dfeb`
**Requête :** `boss atw ninja-epic on feat/ninja` — epic, jusqu'au submit. Mode atw : boss tranche les RLOQ.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

- D1 — atw — ninja.epic.md — decided: x-queue is neither written nor coded in this run; the run works action-loop-spike, ninja-skeleton, forum-reply, source-visit, reddit-ratio and ninja-deploy. Why: the request and the epic (Gap-NINJAOUTREACH-1) make x-queue wait for its X screen in Claude Design. Cost-if-wrong: reversible-in-epic. Confidence: high.
- D2 — atw — ninja.epic.md — decided: ninja-deploy is coded and submitted without any real deploy (no deploy.sh recette or prod, no AWS write, no Terraform apply); the real deploy is left to Nicolas as QA. Why: the request forbids a real deploy and asks to stop before it. Cost-if-wrong: reversible-in-story. Confidence: high.
- D3 — atw OQ-FORUMREPLY-1 — forum-reply.story.md — decided: the Proposition, the server computes the link verdict from the message threshold and the account counters; Claude only posts what it read of the charter, shown by the UI. Why: the verdict stays testable and a link is posted only when the place's rules allow it; a verdict judged by Claude would depend on a free reading of the browser. Cost-if-wrong: reversible-in-story. Confidence: high.
- D4 — atw OQ-NINJADEPLOY-1 — ninja-deploy.story.md — decided: the Proposition, one password read from the server environment, exchanged for an HttpOnly session cookie; Claude Code's token stays a separate Bearer secret. Why: one user, no account nor identity provider; a Caddy basic auth was set aside, it moves the rule out of the app and does not separate Claude Code's token from Nicolas's session. Cost-if-wrong: reversible-in-story. Confidence: medium.
- D5 — atw — ninja-skeleton.story.md — decided: OQ-NINJASKELETON-1, signed by storyman, is left to its fold; bsman and designman are asked to check it against the epic (one app, two packages, no module). Why: a filled Resolution is never rewritten by boss; yarn workspaces under apps/ninja give each package its own manifest, which the root CLAUDE.md calls a module or an app. Cost-if-wrong: reversible-in-story. Confidence: medium.
