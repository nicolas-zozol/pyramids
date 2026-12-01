# Questions et décisions : micro-intro-visits

**Date :** 2026-12-01
**Branche :** epic/robusta-v2, à `0d301ea`
**Requête :** `boss atw micro-intro-visits on epic/robusta-v2` — story hors epic, jusqu'au submit. Mode atw : boss tranche les RLOQ.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

- D1 — atw — micro-intro-visits.story.md — decided: run on the current branch epic/robusta-v2, no feat/micro-intro-visits branch; Gap-HELLOVISITS-1, answered `lgtm` by Nicolas, folded by storyman. Why: the request names this branch and the answer. Cost-if-wrong: reversible-in-story. Confidence: high.
- D2 — atw — micro-intro-visits.story.md — decided: `harness check doc` failed on `missing section Acceptance Criteria` (the story, as committed in eb4277b, titles it `## Critères d'acceptation`); storyman relaunched once to restore the shared header `## Acceptance Criteria`, the AC unchanged. Why: the header is shared by both series and the check reads it; the cause predates the run and is removable. Cost-if-wrong: reversible-in-story. Confidence: high.
- D3 — atw Gap-HELLOVISITS-1 — micro-intro-visits.brainstorm.md — decided: the Proposition, `HelloBand` reads a marker carried by the prerendered document, the same at server render and at hydration, no script added; designman fixes the marker. Why: the home hydrates (TanStack Start bundle in `dist/client/index.html`), so without a marker the version without the band gets it back at hydration; a document marker keeps both versions identical but for the band. Cost-if-wrong: reversible-in-story. Confidence: medium.
- D4 — atw OQ-HELLOVISITS-5 — micro-intro-visits.brainstorm.md — decided: the Proposition, one edge function invocation per home request is accepted. Why: the function runs on the home paths only, a volume bounded by the home's visits; removing it brings back the band at every visit, nothing else breaks. Cost-if-wrong: reversible-in-story. Confidence: medium.
- D5 — atw OQ-HELLOVISITS-2 — micro-intro-visits.design.md — decided: the Proposition, the line on `rb_visits` and `rb_seen` is one paragraph right after the logs line of the privacy page, no new heading, in the three Locales. Why: the page already lists what is stored and for how long; the handoff asks for one line. Cost-if-wrong: reversible-in-story. Confidence: high.
- D6 — atw — micro-intro-visits.story.md — decided: implementation committed in c8ddded (checkbot green, Review without objection); the HEAD found counting as a visit on the draft deploy goes to the fix loop as FIX-HELLOVISITS-1, attempt 1 on tddman. Why: AC-HELLOVISITS-6 counts only GET requests; a bug inside the story's scope is fixed in the run. Cost-if-wrong: reversible-in-story. Confidence: high.
- D7 — atw FIX-HELLOVISITS-1 — micro-intro-visits.fix.md — decided: FIX-HELLOVISITS-1 left open, the story submitted with fix. Why: attempt 1 showed on three draft deploys that a HEAD on the home reaches the Netlify edge function as a GET with the same headers, and that the edge function `method` config neither excludes nor selects HEAD; the next attempt was refused (`budget-exhausted minutes 29/15`). Keeping or narrowing AC-HELLOVISITS-6 for HEAD is Nicolas's. Cost-if-wrong: reversible-in-story. Confidence: high.
