# Questions et décisions : joinlist

**Date :** 2026-11-29
**Branche :** epic/robusta-v2, à `31e97c3`
**Requête :** `boss atw joinlist` — story hors epic, jusqu'au submit. Mode atw : boss tranche les RLOQ.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

- D1 — atw — joinlist.story.md — decided: run on the current branch epic/robusta-v2, no feat/joinlist branch. Why: the request names this branch and forbids creating one without asking; the atw preset would expect feat/joinlist. Cost-if-wrong: reversible-in-story. Confidence: high.
- D2 — atw Gap-JOINLIST-1 — joinlist.brainstorm.md — decided: the Proposition, a one-line retry message in the three Locales styled as the field error, popup open, address kept; Claude Design told afterwards. Why: never show a thank-you that did not happen; waiting for a new board would block the story, and a new board state is out of reach of this run. Cost-if-wrong: reversible-in-story. Confidence: medium.
- D3 — atw OQ-JOINLIST-2 — joinlist.brainstorm.md — decided: the Proposition, a Dockerfile and the local docker-compose.yml in apps/api, the image built and run from the machine side by the infra repository. Why: the run stays inside this repository and publishes nothing; a registry push from here was set aside (a publish side effect, and a registry nobody has chosen). Rated touches-outside first, no stop motive applies since nothing leaves the repo: re-rated. Cost-if-wrong: reversible-in-story. Confidence: medium.
