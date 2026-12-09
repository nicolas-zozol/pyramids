# Questions et décisions : article-pages

**Date :** 2026-12-01
**Branche :** epic/robusta-v2, à `02e7330`
**Requête :** `boss atw article-pages on epic/robusta-v2` — story hors epic, jusqu'au submit. Mode atw : boss tranche les RLOQ.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

- D1 — atw — article-pages.story.md — decided: run on the current branch epic/robusta-v2, no feat/article-pages branch; the stale state file of the api-deploy run replaced by `harness write --reset`. Why: the request names this branch and asks for the reset. Cost-if-wrong: reversible-in-story. Confidence: high.
- D2 — atw — article-pages.story.md — decided: port from the canvas files at version 1796148123-4ae8, newer than the 1795985826-619c of the handoff; rb-compound.css there is the a349bfce4066 the handoff names. Why: the request provides these files; the file wins over the handoff, gaps are reported. Cost-if-wrong: reversible-in-story. Confidence: high.
- D3 — atw Gap-ARTICLECOVER-1 — article-pages.brainstorm.md — decided: the Proposition, the seven missing slots go into `pageCopy` in en, fr and es; the design proposes the fr and es wording, Nicolas rereads it after the run. Why: the handoff wants every text as a slot in the three languages, in the code; `PageCopy` makes a forgotten slot a compile error. Cost-if-wrong: reversible-in-story. Confidence: high.
- D4 — atw Gap-ARTICLECOVER-2 — article-pages.brainstorm.md — decided: the summary becomes optional in the corpus; the build warns on a missing summary and on one over 160 characters, never fails on them; the render tolerates a missing summary (card without `.rb-post-say`, cover without `.rb-lede`). Proposition set aside (summary kept required, build failing). Why: AC-ARTICLECOVER-6 says the build lists articles without summary without failing, and the handoff asks for a warning; an option that contradicts an AC is never retained. Cost-if-wrong: reversible-in-story. Confidence: high.
- D5 — atw Gap-ARTICLECOVER-3 — article-pages.brainstorm.md — decided: the Proposition, the article card and the workshops card move to package `components`, used by `landing`, `article` and `listing`. Why: exporting them from `landing` would make the article and list pages depend on the home page; `components` already holds the pieces shared between pages. Cost-if-wrong: reversible-in-story. Confidence: high.
- D6 — atw Gap-ARTICLECOVER-4 — article-pages.brainstorm.md — decided: the Proposition, `readArticleBody` renders what follows the summary separator; the translation fingerprint stays computed on the whole file. Why: the summary moves to the cover and cannot show twice; the article text itself does not change, as AC-ARTICLECOVER-1 requires. Cost-if-wrong: reversible-in-story. Confidence: high.
- D7 — atw Gap-ARTICLECOVER-1 — article-pages.design.md — decided: the Proposition, an article without summary takes its title as meta description; `check-seo.mjs` does not change. Why: keeps the build from failing on a missing summary (AC-ARTICLECOVER-6, D4) without a cut of the first paragraph; no article of the corpus lacks a summary today. Cost-if-wrong: reversible-in-story. Confidence: high.
