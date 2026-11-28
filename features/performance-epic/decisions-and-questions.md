# Questions et décisions : performance-epic

**Date :** 2026-11-28
**Branche :** epic/robusta-v2, à `53beaad`
**Requête :** `boss atw performance-epic` — epic batch par batch, jusqu'au submit. Mode atw : boss tranche les entrées `ask` par délégation de Nicolas.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

## D0 : branche, état de départ

- Branche courante `epic/robusta-v2` gardée, à la demande de l'appelant : Nicolas interdit une branche nouvelle sans accord, et l'epic porte sur robusta.build v2. Confidence: high.
- Déjà dans l'arbre, non commité : la recopie de la réponse de Claude Design pour le fond pmf (canvas `1795867022-5419`, tuile `pmf-dirt.webp`). Elle appartient à la story pmf-background et part dans son commit d'implémentation. Confidence: high.
- `.claude/settings.local.json`, `features/web-analytics-epic/` et `packages/robusta-design-system/assets/robusta-build-logo-v2.png` restent hors des commits.

## D1 : epic et story performance-baseline (B1)

- epicman update : OQ-SITEPERFORMANCE-1 (Resolution `lgtm` de Nicolas) et OQ-SITEPERFORMANCE-2 (`lgtm (epicman)`) repliées dans `## Décisions structurantes`.
- storyman : story performance-baseline, Infix PERFBASELINE, 6 AC. OQ-PERFBASELINE-1 et 2 signées `lgtm (storyman)`, triées `decide`, ne contredisent aucun AC.
- bsman : OQ-PERFBASELINE-3 à 8 signées `lgtm (bsman)`, triées `decide` (worktree temporaire pour l'ancien CSS, définition d'une longue tâche de peinture, `puppeteer-core`, fichier de budgets, serveur gzip). Aucune entrée `ask`.
- storyman update avec brainstorm : tout replié, aucune entrée nouvelle.

## D2 : design performance-baseline

- designman : DRAFT, 22 R-, 6 AC cités. OQ-PERFBASELINE-3 à 5 signées `lgtm (designman)`, triées `decide`, ne contredisent aucun AC.
- D3 — atw Gap-PERFBASELINE-1 — performance-baseline.design.md — retained: Lighthouse 12.8.2 (engines `>=18.16`) et puppeteer-core 25.19.0 (`>=22.12`) sur Node 22.18, le plancher Node du projet ne bouge pas. Set aside: Lighthouse 13.6.0 avec Node 22.19 exigé. Confidence: medium.
- D4 — atw OQ-PERFBASELINE-2 — performance-baseline.design.md — retained: la Proposition (seuils confirmé / écarté par hypothèse, réglables dans le fichier de budgets). Set aside: aucun autre jeu de seuils. Confidence: medium.
- `CLAUDE.md` racine modifié pendant le run par un autre processus : ni lu comme entrée, ni commité.
- designman update : tout replié ; OQ-PERFBASELINE-6 (Lighthouse se connecte à Chrome par le port de débogage) née du repli, signée `lgtm (designman)`, `decide`. Design APPROVED par boss atw : 6 AC cités mot pour mot, Boundaries non vide.
