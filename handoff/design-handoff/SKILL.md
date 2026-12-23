---
name: design-handoff
description: Handoff entre un canvas de design et Claude Code : émettre un handoff après une modification, l'appliquer côté code, signaler un comportement au design (RFI).
---

# Handoff design ↔ code

Deux sessions travaillent sur la même app :

- **la session de design** (un canvas Claude Design) a la main sur tout ce qui se voit ;
- **Claude Code**, sur le Mac, dans le dépôt, construit l'app et signale au design ce que le canvas ne dit pas.

Elles se parlent par fichiers, dans le dossier de handoff de l'app, dans le dépôt. Git garde l'historique.

Repère d'abord ton rôle :

- tu as les outils d'artefact et un ordinateur relié → suis la partie **Côté design** ;
- tu tournes dans le dépôt (Claude Code) → suis la partie **Côté code**.

## Vocabulaire

- **Handoff** (`H-NNN`) : un ordre de modification du design vers le code. C'est l'Engineering Change Order (ECO) de l'ingénierie : il fige une version du canvas et dit quoi changer.
- **RFI** (`RFI-NNN`) : une question ou un signalement du code vers le design, comme la *request for information* d'un chantier. Elle suit le format des open questions de RB Compound : `Proposition`, `Rationale`, `Resolution`. `lgtm` accepte la Proposition telle quelle.
- **Récolement** (as-built) : ce que le code a réellement construit quand il s'écarte du canvas. C'est la section « Changements venus du code » du journal.
- **Empreinte** : le sha256 d'un fichier du canvas. Il dit ce qui a changé depuis le dernier handoff.

## Qui a la main

| Sujet | Référence | Rôle de l'autre côté |
|---|---|---|
| Ce qui se voit : écrans, textes, états (vide, chargement, erreur), transitions et animations, raccourcis, enchaînements | design | le code implémente ; s'il ne peut pas, il ouvre une RFI |
| API, données, persistance, performance, sécurité, déploiement, structure du code | code | le design n'en parle pas |
| Comportements que le canvas ne peut pas montrer : délais, reprises, ordre des événements, cas limites | le code propose par RFI | le design tranche |

Deux règles complètent ce tableau :

- **Le code n'ajoute aucun élément visible absent du canvas sans ouvrir une RFI.**
- **Exception** : quand Nicolas déclare que le code fait référence pour un changement, le design aligne le canvas et note le changement dans « Changements venus du code ». Aucun handoff n'est alors nécessaire.

## Le dossier de handoff

Il est déclaré dans le `CLAUDE.md` du dépôt, par une ligne `Handoff <app> : <chemin>`. À défaut, c'est `handoff/<app>/` à la racine du dépôt. Le premier qui le crée ajoute cette ligne au `CLAUDE.md`.

```
handoff/<app>/
  JOURNAL.md
  H-001-<sujet>-<AAAA-MM-JJ>.md
  RFI-001-<sujet>.md
  canvas/          copie des fichiers project/ du canvas au dernier handoff (sans ds/)
```

`JOURNAL.md` contient six parties :

1. **En-tête** : l'app, l'URL et le slug du canvas, le design system (URL et version).
2. **Handoffs** : un tableau avec le numéro, la date UTC, le fichier, la version du canvas, le statut (`issued` → `in-progress` → `submitted` → `done`), le commit et le contenu en une ligne.
3. **Empreintes** des fichiers `project/` du canvas au dernier handoff.
4. **Dans le canvas, pas encore transmis.**
5. **Changements venus du code** : la date, la source, le changement, la suite (`RFI-n`, aligné ou refusé).
6. **RFI** : un tableau avec le numéro, le statut (`open` → `answered` → `closed`), si elle est bloquante, le sujet et le handoff lié.

## Côté design

### Au début d'une session de design

1. Lis `JOURNAL.md` et les RFI `open` dans le dossier de handoff, sur l'ordinateur relié.
2. Présente à Nicolas les RFI ouvertes, les statuts des handoffs et les changements venus du code. Pour chaque RFI, propose une réponse.
3. Nicolas répond (`lgtm` ou une phrase). Écris sa réponse dans la `Resolution` du fichier RFI et passe la RFI à `answered`.
4. Si la réponse change le canvas, modifie le canvas : le prochain handoff portera ce changement.

### Émettre un handoff

Émets un handoff après chaque modification du canvas, ou quand Nicolas le demande.

1. **Trouve ce qui a changé.** Liste les fichiers `project/` du canvas avec leurs empreintes et compare-les à la table du journal. Ajoute ce que liste la section « pas encore transmis », puis lis les fils de commentaires du canvas ouverts ou continués depuis la date du dernier handoff.
2. **Écris le handoff** `H-NNN-<sujet>-<AAAA-MM-JJ>.md`, avec la structure ci-dessous. NNN = le plus grand numéro existant + 1.
3. **Copie les fichiers changés** du canvas dans `canvas/`, en remplaçant les anciens : git garde l'historique.
4. **Mets à jour `JOURNAL.md`** :
   - une nouvelle ligne au statut `issued` ;
   - la table des empreintes, remplacée ;
   - la section « pas encore transmis », vidée ;
   - les RFI que le handoff porte, passées à `closed`.
5. **Donne à Nicolas** le nom du handoff et la phrase à dire à Claude Code : « applique le handoff H-NNN ».

**Transport** :

- Écris directement dans le dossier du dépôt, sur l'ordinateur relié. Construis les fichiers longs dans ton espace de travail, puis dépose-les ; fais les petites retouches du journal sur place.
- **Jamais de git côté design** : c'est Claude Code qui commite.
- Si l'ordinateur n'est pas relié, remets les fichiers dans la conversation : Nicolas les dépose lui-même.

### Structure d'un handoff

```
# H-NNN — <sujet>

Version du canvas `<id>` (<date UTC>). S'ajoute à H-…, ou remplace H-…
Ne change rien d'autre que ce qui est listé ici.

## Vue d'ensemble
A, B, C… une ligne chacun.

## Où lire le canvas
URL, slug, version ; fichiers de canvas/, planche par planche.

## A — <changement>
Où (planche, élément) ; quoi ; comportement ; critères d'acceptation.

## Réponses aux RFI
RFI-n : la Resolution, et ce qu'elle change.

## En attente
Ce que Nicolas n'a pas tranché : ne pas l'implémenter, ou appliquer la Proposition indiquée.

## Ne pas faire
```

Les critères d'acceptation sont observables à l'écran ou par une commande. Jamais « joli » ou « fluide » sans mesure : une animation donne sa durée en ms et sa courbe.

## Côté code (Claude Code)

### Appliquer un handoff

1. **Trouve le dossier** de handoff dans `CLAUDE.md`, puis lis `JOURNAL.md`. Prends les handoffs `issued`, dans l'ordre des numéros.
2. **Lis le handoff**, puis les fichiers de `canvas/` qu'il cite. Ces copies font foi : le canvas en ligne, si tu y as accès, n'est qu'un contexte, car il a pu changer depuis.
3. **Passe la ligne à `in-progress`.** Dans un dépôt qui suit un workflow de stories (RB Compound), le handoff entre dans ce workflow comme une story, ou comme la mise à jour d'une story : il n'en saute pas les étapes.
4. **Construis.** Les données du canvas sont fictives : ne les reprends jamais.
5. **À la fin**, passe la ligne à `submitted` avec le commit. Note tout écart au canvas dans « Changements venus du code », avec une RFI si l'écart se voit.

### Ouvrir une RFI

Ouvre une RFI quand :

- le canvas ne montre pas un état ou un comportement dont le code a besoin ;
- deux planches se contredisent ;
- une demande est impossible, ou coûteuse, techniquement ;
- un comportement mérite d'être signalé au design : délai, ordre des événements, cas limite.

Fichier `RFI-NNN-<sujet>.md` :

```
---
id: RFI-NNN
status: open
blocking: false
kind: missing-state | behavior | conflict | technical-limit
handoff: H-NNN
raised: AAAA-MM-JJ
---
# RFI-NNN — <la question en une ligne>

Contexte : ce que montre le canvas (planche, élément), ce que fait le code (fichier).
Question :
Proposition : la réponse que le code recommande.
Rationale :
Alternatives :
Resolution :
```

Suite d'une RFI :

- **Non bloquante** (le cas normal) : applique la Proposition, note-la « provisoire (RFI-NNN) » dans le récolement, et continue.
- **Bloquante**, seulement si le choix est irréversible ou change beaucoup ce qui se voit : arrête ce point-là, pas le reste.
- Ajoute la ligne de la RFI au tableau du journal.
- Vise peu de RFI : une par sujet, regroupées par handoff.

## Règles d'écriture

- **Le design écrit** :
  - les handoffs `H-*` et le dossier `canvas/` ;
  - les nouvelles lignes `issued` du tableau des handoffs ;
  - la table des empreintes et la section « pas encore transmis » ;
  - la `Resolution` des RFI, et leur passage à `answered` puis `closed`.
- **Le code écrit** :
  - les statuts `in-progress` et `submitted`, et le commit ;
  - la section « Changements venus du code » ;
  - les fichiers RFI, sauf leur `Resolution`, et leur ligne dans le tableau.
- **Nicolas** passe un handoff à `done` après sa recette.
- **Personne ne réécrit un handoff émis** : on en émet un nouveau qui le complète ou le remplace. Un numéro n'est jamais réutilisé.
