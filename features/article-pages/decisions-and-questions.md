# Questions et décisions : article-pages

**Date :** 2026-12-01
**Branche :** epic/robusta-v2, à `02e7330`
**Requête :** `boss atw article-pages on epic/robusta-v2` — story hors epic, jusqu'au submit. Mode atw : boss tranche les RLOQ.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

- D1 — atw — article-pages.story.md — decided: run on the current branch epic/robusta-v2, no feat/article-pages branch; the stale state file of the api-deploy run replaced by `harness write --reset`. Why: the request names this branch and asks for the reset. Cost-if-wrong: reversible-in-story. Confidence: high.
- D2 — atw — article-pages.story.md — decided: port from the canvas files at version 1796148123-4ae8, newer than the 1795985826-619c of the handoff; rb-compound.css there is the a349bfce4066 the handoff names. Why: the request provides these files; the file wins over the handoff, gaps are reported. Cost-if-wrong: reversible-in-story. Confidence: high.
