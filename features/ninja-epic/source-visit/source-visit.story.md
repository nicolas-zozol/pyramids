---
lastUpdate: '2026-12-03'
feature: source-visit
infix: SOURCEVISIT
status: ACTIVE
dependsOn: forum-reply
reintegration: '2026-12-03'
---

# Story : Visiter une source, les fils trouvés deviennent des tâches

## Story

En tant qu'éditeur de sites de contenu, je veux que Claude visite à intervalle régulier un forum que je suis, lise en entier les fils des 7 derniers jours et me propose ceux où je peux aider, afin de ne plus chercher moi-même les fils où répondre, et de les traiter dans le flux de `forum-reply`.

## Contexte & objectif

`forum-reply` suppose que Nicolas a déjà une tâche « répondre à un fil ». Cette story produit ces tâches : une source (un forum) a une cadence (tous les N jours) ; quand elle est due, une tâche « visiter une source » apparaît dans la file. Claude ouvre les rubriques de la source, lit en entier les fils des 7 derniers jours et dépose ceux qui méritent une réponse. Nicolas décide pour chaque fil : en faire une tâche, ou l'ignorer.

Une source correspond à un lieu de `forum-reply` (un forum), par sa clé. Elle est une fiche en base, créée avec son lieu par un script de seed ou une route du serveur ; seule la cadence se modifie depuis la fiche de visite, il n'y a pas d'écran d'administration des sources. Le seed fixe des cadences de 7 jours ou moins : au-delà, les fils intermédiaires échappent à la fenêtre de lecture de 7 jours, angle mort assumé.

Spécification de l'interface : planche « visiter une source » du canvas Claude Design « Ninja » (données fictives, jamais reprises). Le serveur et l'UI se testent automatiquement ; le pilotage du navigateur par Claude in Chrome ne s'automatise pas et reste une QA manuelle de Nicolas.

## Visite d'une source

- Fiche de la visite : dernière visite et cadence, statistiques de la source (dernier message du forum, messages sur 30 jours, compteurs du compte de Nicolas : messages, messages avec lien), règle de lien du lieu telle que `forum-reply` la porte, les trois étapes de Claude pendant la visite.
- Fils repérés : titre, nombre de réponses, âge. Chacun est ouvert, ajouté à la session ou ignoré ; un fil déjà présent dans la session est marqué « déjà dans la session » et n'est pas proposé une seconde fois.
- Identité d'un fil : son URL normalisée (sans fragment ni paramètres de suivi), dans le périmètre de la source. Elle sert au dédoublonnage, à « ignoré » et à « déjà répondu », lu dans les messages publiés de `forum-reply` rattachés à cette URL.
- Un fil ni ajouté ni ignoré à « visite faite » reste « repéré » : il n'est pas ignoré, et une visite suivante le retrouve s'il a moins de 7 jours. Un fil ignoré le reste, même s'il reçoit de nouvelles réponses.
- Un fil ajouté devient une tâche « répondre à un fil » du flux `forum-reply`, avec le lien de sa source ; Claude le lit en entier avant d'écrire le brouillon.
- La tâche « visiter une source » est créée par le serveur à la lecture de la file, de façon idempotente (une seule tâche ouverte par source), sans planificateur ni cron.
- « Visite faite » (⌃P) clôt la visite et date la dernière visite, même si Claude n'a rien déposé (Nicolas a pu visiter à la main) ; « passer » (⌃S) la passe avec une raison, comme toute tâche.
- Un passage avec raison, autre que « à reprendre demain », reporte l'échéance à la date du passage plus la cadence, sans toucher à la dernière visite ; « à reprendre demain » la remet au lendemain.
- Hors périmètre : la visite des subreddits (`reddit-ratio`) et de X (`x-queue`), la pause d'un lieu.

## Acceptance Criteria

- AC-SOURCEVISIT-1 : Given une source dont la cadence est échue, When Nicolas ouvre la file, Then une tâche « visiter une source » l'attend, avec la date de la dernière visite (« jamais visitée » pour une source neuve, échue d'emblée), la cadence et les statistiques de la source ; une source dont la cadence n'est pas échue n'en propose pas, et une visite déjà ouverte ne donne jamais une seconde tâche pour la même source.
- AC-SOURCEVISIT-2 : Given une visite ouverte, When Claude dépose le résultat de la visite, Then les fils où Nicolas peut aider sont attachés à la visite, chacun avec son titre, son nombre de réponses, son âge et son lien ; la lecture des rubriques et des fils des 7 derniers jours relève de la QA manuelle.
- AC-SOURCEVISIT-3 : Given les fils repérés, When Nicolas ajoute un fil, Then une tâche « répondre à un fil » rattachée à la source et à la visite entre dans la session, et le fil passe à « ajouté à la session » sans pouvoir être ajouté deux fois.
- AC-SOURCEVISIT-4 : Given les fils repérés, When Nicolas en ignore un, Then il passe à « ignoré », ne devient pas une tâche, et n'est pas reproposé aux visites suivantes de la source.
- AC-SOURCEVISIT-5 : Given une visite terminée, When Nicolas choisit « visite faite », Then la dernière visite de la source est datée, la prochaine échéance se calcule à partir d'elle avec la cadence, et la tâche sort de la file ; les fils ni ajoutés ni ignorés ne sont pas ignorés pour autant.
- AC-SOURCEVISIT-6 : Given une visite que Nicolas passe avec une raison, When la raison est enregistrée, Then elle reste attachée à la tâche et la source n'est pas reproposée avant la date du passage plus la cadence ; avec « à reprendre demain », elle revient le lendemain, ses fils déjà décidés conservés.
- AC-SOURCEVISIT-7 : Given les cas limites, When ils sont rejoués, Then une visite sans fil trouvé se termine proprement et se date quand même ; un fil déjà répondu par Nicolas ou déjà dans la session n'est pas reproposé ; un fil trouvé deux fois dans la même visite, ou par un dépôt de résultat rejoué, n'apparaît qu'une fois ; une visite interrompue (navigateur fermé, forum hors ligne) laisse la tâche ouverte, sans dater de dernière visite ni créer de tâche partielle.

## Boundaries

```
  Claude Code ──(HTTP)──→ app ninja
    [source-visit: dépose les fils repérés d'une visite]
  UI (SPA) ──(HTTP)──→ app ninja
    [source-visit: ajouter, ignorer, visite faite, passer avec raison]
  app ninja ──(interne)──→ file de tâches et lieux de forum-reply
    [source-visit: un fil ajouté crée une tâche « répondre à un fil » ;
     lit les messages publiés ; jamais l'inverse]
```

HTTP API of app `ninja`, extension de celle de l'epic (`GET` et `POST /api/actions`, `POST /api/tasks/{id}/results`). Aucune route nouvelle n'est figée ici ; designman aligne les noms avec `forum-reply`. Types de tâche proposés : `visit` et `reply` ; actions en kebab-case (`thread-add`, `thread-ignore`, `visit-done`, et le passage avec raison de `forum-reply`) ; kind de résultat `spotted`. La story fixe les faits que l'API porte :

- Une source : clé du lieu, rubriques à ouvrir, cadence en jours, dernière visite, échéance reportée.
- Une visite : tâche de type « visite », avec ses fils repérés et l'état de chacun (repéré, ajouté, ignoré ; « déjà dans la session » se déduit de l'existence d'une tâche de réponse).
- Résultat de Claude Code pour une visite : la liste des fils repérés, déposée par `POST /api/tasks/{id}/results`.
- Actions de Nicolas : ajouter un fil, ignorer un fil, visite faite, passer avec raison, passées par `POST /api/actions`.

Aucune clé d'API Anthropic côté serveur (décision de l'epic) : le choix des fils où Nicolas peut aider se fait dans la session de Claude Code, qui a lu les fils.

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
