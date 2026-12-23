# Handoffs du canvas Ninja vers Claude Code

Ce journal répond à deux questions :

- qu'est-ce qui a changé dans le canvas depuis le dernier handoff ?
- qu'est-ce que le code a signalé au design depuis ?

**L'app** : `apps/ninja`.

**Le canvas** : https://claude.ai/code/artifact/d4a09961-45de-4864-a796-2afefe9ec39a. Slug `d4a09961-45de-4864-a796-2afefe9ec39a`, aussi https://claude.ai/artifact/TFrd8Sw1SJR27WdTkmcbYu.

**Le design system** : Robusta Build, https://claude.ai/code/artifact/ba6c99aa-148b-4969-b3fa-df3634019de3, version `1796055768-672b`, copiée dans le canvas sous `ds/robusta/`. Dans le code, c'est le module `packages/robusta-design-system`.

**Qui a la main** : le design est la référence pour tout ce qui se voit ; le code pour le reste. La méthode complète est dans la skill `design-handoff` ; ses règles essentielles sont résumées en bas de ce fichier.

## Handoffs

| N° | Date (UTC) | Fichier | Version du canvas | Statut | Commit | Contenu |
|---|---|---|---|---|---|---|
| H-000 | 3 déc. 2026, 19:06 | prompt initial et `ninja-prompt-02-ddd-api-session.md`, remis dans la conversation de design, hors dépôt | `1796324764-ce91` | submitted (ninja-epic) | à remplir par Claude Code | Session du jour, quatre planches : répondre à un fil, j'ai publié, visiter une source, Reddit. Raccourcis Ctrl, bandeau « À droite ». |

## Empreintes du canvas au dernier handoff

Contenu identique à la version `1796324764-ce91`, relu le 4 déc. 2026 à la version `1796408121-ab46`. Cette version-là est une mise à jour de l'éditeur : aucune empreinte sous `project/` n'a changé.

Copie des fichiers : `canvas/`. On ne copie pas `ds/` : le design system vit dans le dépôt.

| Fichier | sha256 (12 premiers caractères) |
|---|---|
| `project/Main.dc.html` | `dc09cb4ddd00` |
| `project/Publication.dc.html` | `6c0f165f1630` |
| `project/Visite.dc.html` | `006a52753f78` |
| `project/Reddit.dc.html` | `e3788a709109` |
| `project/canvas.json` | `840fce7a79bf` |

## Dans le canvas, pas encore transmis à Claude Code

Rien.

## Changements venus du code (récolement)

Ce sont les écarts au canvas que le code a tranchés seul, relevés dans `features/ninja-epic/decisions-and-questions.md` le 4 déc. 2026. Un écart qui se voit attend une décision du design.

| Date | Source | Changement | Suite |
|---|---|---|---|
| 3 déc. 2026 | D11, `forum-reply.brainstorm.md` | Une charte sans seuil connu donne « lien interdit », motif « règle du lieu inconnue ». | à aligner dans le canvas : état non dessiné |
| 3 déc. 2026 | D13, `reddit-ratio.design.md` | Contrôle « signaler un retrait » sous « En pause », qui ouvre un formulaire : subreddit, date du retrait, motif, reprise préremplie à +14 jours. | RFI-001 |
| 3 déc. 2026 | D19, `source-visit.design.md` | Une source jamais visitée montre ses compteurs et ses statistiques en « pas encore lues ». | à aligner dans le canvas : état non dessiné |
| 3 déc. 2026 | D21, `forum-reply.design.md` | La case « Inclure un lien » du canvas n'est pas livrée : le verdict du serveur décide seul. | RFI-002 |

## Questions du code au design (RFI)

| RFI | Statut | Bloquante | Sujet | Handoff |
|---|---|---|---|---|
| RFI-001 | open | non | Le contrôle « signaler un retrait » (D13) : le garder tel quel, ou le dessiner autrement ? | H-000 |
| RFI-002 | open | non | La case « Inclure un lien » (D21) : la retirer du canvas, ou la livrer plus tard ? | H-000 |
| RFI-003 | open | oui, pour `x-queue` | L'écran File X, à concevoir dans le canvas avant la story `x-queue` (Gap-NINJAOUTREACH-1 de l'epic). | — |

Ces trois RFI ont été ouvertes par la session de design, d'après le journal de décisions du code. Les suivantes seront écrites par Claude Code dans des fichiers `RFI-NNN-<sujet>.md`, à côté de ce journal.

## Règles (résumé de la skill)

**Ce que le design écrit** :

- les handoffs `H-NNN-<sujet>-<AAAA-MM-JJ>.md` et le dossier `canvas/` ;
- dans le tableau des handoffs : une nouvelle ligne au statut `issued` ;
- la table des empreintes, et la section « pas encore transmis » ;
- la `Resolution` des RFI, qu'il passe à `answered`, puis à `closed` quand un handoff la porte.

**Ce que le code écrit** :

- les statuts `in-progress` puis `submitted`, et le commit ;
- la section « Changements venus du code » ;
- les fichiers RFI, sauf leur `Resolution`, et leur ligne dans le tableau.

**Ce que fait Nicolas** : il passe un handoff à `done` après sa recette.

**Les règles communes** :

- personne ne réécrit un handoff émis : on en émet un nouveau qui le complète ou le remplace ;
- un numéro n'est jamais réutilisé ;
- une RFI non bloquante n'arrête rien : le code applique sa `Proposition` à titre provisoire et le note dans le récolement.
