# Questions et décisions : leavelist

**Date :** 2026-11-30
**Branche :** epic/robusta-v2, à `1c2c125`
**Requête :** `boss atw new story leavelist` — story hors epic, jusqu'au submit. Mode atw : boss tranche les RLOQ.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

- D1 — atw — leavelist.story.md — decided: run on the current branch epic/robusta-v2, no feat/leavelist branch. Why: the request names this branch; the atw preset would expect feat/leavelist. Cost-if-wrong: reversible-in-story. Confidence: high.
- D2 — atw OQ-LEAVELIST-1 — leavelist.story.md — decided: the Proposition, the token route and its column stay untouched until emails carry a signed link. Why: removing them costs a migration and a public contract to reopen when emails exist; keeping them costs nothing. Cost-if-wrong: reversible-in-story. Confidence: high.
- D3 — atw OQ-LEAVELIST-2 — leavelist.story.md — decided: the Proposition, a subscriber's address is kept until they leave the list or the Rooftop opening message is sent, and the privacy page says so; the story that sends that message deletes the list. Why: the popup promises one message, so keeping the address after it has no purpose; "until you leave" alone would announce an unbounded retention of personal data. Cost-if-wrong: reversible-in-story. Confidence: medium.
- D4 — atw — leavelist.design.md — decided: the missing space in the invalid class of the popup form (reported by designman) is captured as FIX-JOINLIST-3 in joinlist.fix.md, not fixed in this story. Why: the popup is joinlist's code, outside the leave and privacy pages; no step of this story depends on it. Cost-if-wrong: reversible-in-story. Confidence: high.
- D5 — atw — leavelist.design.md — decided: FIX-JOINLIST-3 is fixed in this run, by tddman's relaunch, and stamped with the other two; D4 is overridden. Why: tddman returned BLOCKED, the joinlist e2e test of the wrong address state stays red on that missing space, and AC-LEAVELIST-6 requires the whole e2e green; the popup is in the same app, in no other epic, so no stop motive applies. Cost-if-wrong: reversible-in-story. Confidence: high.
- D6 — atw — leavelist.story.md — decided: the submit's reservations do not stop the run; root.archi.md and the design link of apps/api/README.md are refreshed by archiman root and docman in this run; the joinlist story and design (last clause of AC-JOINLIST-8, exit "never by address") stay for the user, since an update would reopen a SUBMITTED story; the minor archi drift (415 and schema_migration in api.archi.md, pg in robusta-build.archi.md, entry-file headers) is reported. Why: none of them changes the delivered behaviour; reopening joinlist is the user's call. Cost-if-wrong: reversible-in-story. Confidence: medium.

## Issue du run

- leavelist SUBMITTED : brainstorm `f7c7f64`, design `b2d13d5`, code `47981c7`, submit `638729c`, archi `b5fc5db`.
- FIX-JOINLIST-1, FIX-JOINLIST-2 et FIX-JOINLIST-3 fixés, `joinlist.fix.md` CLOSED.
- Arrêt motif 7 après le submit : `harness tidy run` refuse un arbre sale (`.claude/settings.local.json`, `CLAUDE.md`, travail non commité hors du run). La branche n'a aucun commit fixup, rien n'est à absorber. Revue (Phase 7 bis) non lancée : la story n'a pas d'epic à relire.
- Reste pour Nicolas : relire les textes de confidentialité en, fr, es avant tout push ; la dernière clause de AC-JOINLIST-8 et la sortie « jamais par adresse » dans `joinlist.story.md` et `joinlist.design.md`.
