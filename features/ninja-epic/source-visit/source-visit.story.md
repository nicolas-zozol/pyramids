---
lastUpdate: '2026-12-03'
feature: source-visit
infix: SOURCEVISIT
status: ACTIVE
dependsOn: forum-reply
---

# Story : Visiter une source, les fils trouvés deviennent des tâches

## Story

En tant qu'éditeur de sites de contenu, je veux que Claude visite à intervalle régulier un forum que je suis, lise en entier les fils des 7 derniers jours et me propose ceux où je peux aider, afin de ne plus chercher moi-même les fils où répondre, et de les traiter dans le flux de `forum-reply`.

## Contexte & objectif

`forum-reply` suppose que Nicolas a déjà une tâche « répondre à un fil ». Cette story produit ces tâches : une source (un forum) a une cadence (tous les N jours) ; quand elle est due, une tâche « visiter une source » apparaît dans la file. Claude ouvre les rubriques de la source, lit en entier les fils des 7 derniers jours et dépose ceux qui méritent une réponse. Nicolas décide pour chaque fil : en faire une tâche, ou l'ignorer.

Spécification de l'interface : planche « visiter une source » du canvas Claude Design « Ninja » (données fictives, jamais reprises). Le serveur et l'UI se testent automatiquement ; le pilotage du navigateur par Claude in Chrome ne s'automatise pas et reste une QA manuelle de Nicolas.

## Visite d'une source

- Fiche de la visite : dernière visite et cadence, statistiques de la source (dernier message du forum, messages sur 30 jours, compteurs du compte de Nicolas : messages, messages avec lien), règle de lien du lieu telle que `forum-reply` la porte, les trois étapes de Claude pendant la visite.
- Fils repérés : titre, nombre de réponses, âge. Chacun est ouvert, ajouté à la session ou ignoré ; un fil déjà présent dans la session est marqué « déjà dans la session » et n'est pas proposé une seconde fois.
- Un fil ajouté devient une tâche « répondre à un fil » du flux `forum-reply`, avec le lien de sa source ; Claude le lit en entier avant d'écrire le brouillon.
- « Visite faite » (⌃P) clôt la visite et date la dernière visite ; « passer » (⌃S) la passe avec une raison, comme toute tâche.
- Hors périmètre : la visite des subreddits (`reddit-ratio`) et de X (`x-queue`), la pause d'un lieu.

## Acceptance Criteria

- AC-SOURCEVISIT-1 : Given une source dont la cadence est échue, When Nicolas ouvre la file, Then une tâche « visiter une source » l'attend, avec la date de la dernière visite, la cadence et les statistiques de la source ; une source dont la cadence n'est pas échue n'en propose pas.
- AC-SOURCEVISIT-2 : Given une visite ouverte, When Nicolas la lance, Then Claude parcourt les rubriques de la source dans le navigateur, lit en entier les fils des 7 derniers jours et dépose les fils où Nicolas peut aider, chacun avec son titre, son nombre de réponses et son âge.
- AC-SOURCEVISIT-3 : Given les fils repérés, When Nicolas ajoute un fil, Then une tâche « répondre à un fil » rattachée à la source et à la visite entre dans la session, et le fil passe à « ajouté à la session » sans pouvoir être ajouté deux fois.
- AC-SOURCEVISIT-4 : Given les fils repérés, When Nicolas en ignore un, Then il passe à « ignoré », ne devient pas une tâche, et n'est pas reproposé aux visites suivantes de la source.
- AC-SOURCEVISIT-5 : Given une visite terminée, When Nicolas choisit « visite faite », Then la dernière visite de la source est datée, la prochaine échéance se calcule à partir d'elle avec la cadence, et la tâche sort de la file.
- AC-SOURCEVISIT-6 : Given une visite que Nicolas passe avec une raison, When la raison est enregistrée, Then elle reste attachée à la tâche, la source n'est pas reproposée avant sa prochaine échéance, sauf pour « à reprendre demain ».
- AC-SOURCEVISIT-7 : Given les cas limites, When ils sont rejoués, Then une visite sans fil trouvé se termine proprement et se date quand même ; un fil déjà répondu par Nicolas ou déjà dans la session n'est pas reproposé ; un fil trouvé deux fois dans la même visite n'apparaît qu'une fois ; une visite interrompue (navigateur fermé, forum hors ligne) laisse la tâche ouverte, sans dater de dernière visite ni créer de tâche partielle.

## Boundaries

```
  Claude Code ──(HTTP)──→ app ninja
    [source-visit: dépose les fils repérés d'une visite]
  UI (SPA) ──(HTTP)──→ app ninja
    [source-visit: ajouter, ignorer, visite faite, passer avec raison]
  app ninja ──(interne)──→ file de tâches de forum-reply
    [source-visit: un fil ajouté crée une tâche « répondre à un fil »]
```

HTTP API of app `ninja`, extension de celle de l'epic (`GET` et `POST /api/actions`, `POST /api/tasks/{id}/results`). Aucune route nouvelle n'est figée ici ; la story fixe les faits que l'API porte :

- Une source : clé, rubriques à ouvrir, cadence en jours, dernière visite.
- Une visite : tâche de type « visite », avec ses fils repérés et l'état de chacun (ouvert, ajouté, ignoré, déjà dans la session).
- Résultat de Claude Code pour une visite : la liste des fils repérés, déposée par `POST /api/tasks/{id}/results`.
- Actions de Nicolas : ajouter un fil, ignorer un fil, visite faite, passer avec raison, passées par `POST /api/actions`.

Aucune clé d'API Anthropic côté serveur (décision de l'epic) : le choix des fils où Nicolas peut aider se fait dans la session de Claude Code, qui a lu les fils.

## Open Questions & Gaps

- OQ-SOURCEVISIT-1 : Les sources (forum, rubriques, cadence) se créent comment dans ce premier jet ?
- Proposition: une source est une fiche en base, créée par un script de seed ou une route du serveur ; seule la cadence se modifie depuis la fiche de visite. Pas d'écran d'administration des sources.
- Rationale: le prototype montre la cadence mais aucun écran de gestion ; un écran de plus alourdirait une story dont la valeur est la visite.
- Rloq: false
- Resolution: lgtm (storyman)

## Documentation updates

- create la description de la visite d'une source (cadence, fils repérés, états) dans `apps/ninja/ninja.archi.md` — why: contrat des faits que l'API porte
- change l'usage de Ninja dans `apps/ninja/README.md` — why: expliquer la visite et sa cadence
- create la liste des vérifications manuelles de la visite dans `apps/ninja/README.md` — why: QA manuelle de Nicolas, ci-dessous

## QA manuelle (Claude in Chrome)

Non testable par un agent automatique, à faire par Nicolas sur un forum réel :

- Claude ouvre les rubriques de la source et lit les fils des 7 derniers jours dans le navigateur piloté.
- Les fils déposés sont bien ceux des 7 derniers jours, lus en entier.
- Le réveil de Claude Code sur « lancer la visite » et le préchargement de la tâche suivante.

Testé automatiquement : échéance de la cadence, états des fils, création de la tâche, dédoublonnage, passer avec raison, dépôt du résultat de visite par REST avec un faux Claude Code.

## Dependencies

- Dep 1: `forum-reply`, la file de tâches, la tâche « répondre à un fil » et le passage avec raison.
