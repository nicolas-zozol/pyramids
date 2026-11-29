# Questions et décisions : joinlist

**Date :** 2026-11-29
**Branche :** epic/robusta-v2, à `31e97c3`
**Requête :** `boss atw joinlist` — story hors epic, jusqu'au submit. Mode atw : boss tranche les RLOQ.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

- D1 — atw — joinlist.story.md — decided: run on the current branch epic/robusta-v2, no feat/joinlist branch. Why: the request names this branch and forbids creating one without asking; the atw preset would expect feat/joinlist. Cost-if-wrong: reversible-in-story. Confidence: high.
- D2 — atw Gap-JOINLIST-1 — joinlist.brainstorm.md — decided: the Proposition, a one-line retry message in the three Locales styled as the field error, popup open, address kept; Claude Design told afterwards. Why: never show a thank-you that did not happen; waiting for a new board would block the story, and a new board state is out of reach of this run. Cost-if-wrong: reversible-in-story. Confidence: medium.
- D3 — atw OQ-JOINLIST-2 — joinlist.brainstorm.md — decided: the Proposition, a Dockerfile and the local docker-compose.yml in apps/api, the image built and run from the machine side by the infra repository. Why: the run stays inside this repository and publishes nothing; a registry push from here was set aside (a publish side effect, and a registry nobody has chosen). Rated touches-outside first, no stop motive applies since nothing leaves the repo: re-rated. Cost-if-wrong: reversible-in-story. Confidence: medium.
- D4 — atw Gap-JOINLIST-1 — joinlist.design.md — decided: CORS in prod allows the two origins of the site, https://www.robusta.build (the one browsers send) and https://robusta.build (named by AC-JOINLIST-7); every other origin is refused; AC-JOINLIST-7 is corrected through storyman update to name both. Why: the story named the apex, which only answers 301; www alone (the Proposition) would refuse the origin AC-JOINLIST-7 names, the apex alone would break AC-JOINLIST-1 in prod. Cost-if-wrong: reversible-in-story. Confidence: high.
- D5 — atw Gap-JOINLIST-2 — joinlist.design.md — decided: the Proposition, check-seo.mjs gets a named list of expected pages, the three privacy paths, each cited with FIX-JOINLIST-1, removed when the page is created. Why: the exception stays visible in the code; an absolute URL that slips past the audit was set aside. Cost-if-wrong: reversible-in-story. Confidence: high.
- D6 — atw Gap-JOINLIST-3 — joinlist.design.md — decided: the Proposition, :target keeps opening, closing and the switch to the done screen; the script only sends the address and, on joined, replaces the fragment with #rooftop-waiting-list-done through location.replace; only the POST and the 303 of the handoff go away; the story context is corrected through storyman update. Why: the copied CSS opens the popup by :target, it works before hydration and leaves rb-compound.css untouched; is-open is mock-only. Cost-if-wrong: reversible-in-story. Confidence: high.
- D7 — atw OQ-JOINLIST-4 — joinlist.design.md — decided: the Proposition, apps/api applies its numbered SQL migrations at startup under an advisory lock; the Robusta Build role owns its database, which the infra stack (Dep 2) creates. Why: the schema lives with the code that reads it and is tested on the local Postgres; migrations run by the infra repository were set aside. Rated touches-outside first since it sets a requirement on Dep 2, no stop motive applies (nothing outside the repo is written): re-rated. Cost-if-wrong: reversible-in-story. Confidence: medium.

## Issue du run

- joinlist SUBMITTED : brainstorm `0161850`, design `d356acc`, code `c1f888f`, submit `1eece94`.
- Arrêt motif 7 après le submit : `harness tidy run` refuse un arbre sale (`.claude/settings.local.json`, `CLAUDE.md`, travail non commité hors du run). La branche n'a aucun commit fixup, rien n'est à absorber. Revue (Phase 7 bis) non lancée : la story n'a pas d'epic à relire.
- Reste manuel : le test de remplissage automatique de AC-JOINLIST-5 (Chrome, Firefox, Safari, gestionnaire de mots de passe).
