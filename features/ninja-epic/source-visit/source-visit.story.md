---
lastUpdate: '2026-12-04'
feature: source-visit
infix: SOURCEVISIT
status: SUBMITTED
statusDate: '2026-12-04'
commit: '80aa6b3'
dependsOn: forum-reply
reintegration: '2026-12-03'
---

# Story : Visiter une source, les fils trouvés deviennent des tâches

## Story

En tant qu'éditeur de sites de contenu, je veux que Claude visite à intervalle régulier un forum que je suis, lise en entier les fils des 7 derniers jours et me propose ceux où je peux aider, afin de ne plus chercher moi-même les fils où répondre, et de les traiter dans le flux de `forum-reply`.

## Contexte & objectif

Une source (un forum, lié à un lieu de `forum-reply`) a une cadence en jours ; quand elle est due, le serveur ouvre une tâche « visiter une source » à la lecture de la file. Claude dépose les fils repérés, Nicolas en fait une tâche « répondre à un fil » ou les ignore. Les sources viennent du seed, sans écran d'administration ; seule la cadence se modifie depuis la fiche.

## Livré

### Requirements

- R-SOURCEVISIT-01 : une source est échue quand elle n'a aucune tâche `visit` ouverte et que `today` ≥ max(`lastVisitOn`, `lastPassedOn`) + `cadenceDays` ; une source sans aucune des deux dates est échue d'emblée. `dueOn` se calcule, il n'est pas stocké : un changement de cadence le déplace aussitôt.
- R-SOURCEVISIT-02 : la lecture de la file ouvre une tâche `visit` par source échue par `TaskQueue.openVisit`, avant de rendre la file, sans planificateur ; une tâche `visit` ouverte, même reportée au lendemain, empêche toute seconde visite de la même source.
- R-SOURCEVISIT-03 : `TaskView.visit` rend la source (rubriques, cadence, dernière visite ou `null` pour « jamais visitée », statistiques du forum), `dueOn` et les fils rattachés à cette visite avec leur état. Lieu, règle de lien, compteurs du compte et verdict sont le `place: PlaceView` de la `TaskView` de `forum-reply` ; l'UI compose les trois étapes de Claude à partir des rubriques et du verdict.
- R-SOURCEVISIT-04 : les statistiques du forum (dernier message, messages sur 30 jours) viennent du dernier dépôt qui les porte, avec leur jour de lecture ; avant le premier, elles valent `null` et l'UI affiche « pas encore lus ». Les compteurs du compte s'affichent toujours, depuis le lieu.
- R-SOURCEVISIT-05 : `PATCH /api/sources/{id}` change la cadence seule, entier ≥ 1, sans plafond ; il ne touche ni aux dates ni à une visite ouverte.
- R-SOURCEVISIT-21 : `kind: 'spotted'` n'est accepté que sur une tâche `visit` ouverte, avec l'`actionId` d'une action de cette tâche ; le dépôt brut entre dans le journal des résultats de la tâche par `TaskQueue.logResult`. Plusieurs dépôts par visite sont permis et s'additionnent, quelle que soit l'action (⌃O relancé, reprise le lendemain) ; une liste vide est valide.
- R-SOURCEVISIT-22 : la clé d'un fil est celle de `threadKey`, R-FORUMREPLY-09, la même pour un fil déposé et pour une tâche créée à la main. L'URL gardée pour l'ouvrir est celle du premier dépôt, sans fragment ni paramètres de suivi.
- R-SOURCEVISIT-23 : un fil est dans le périmètre de la source quand sa clé commence par la clé du lieu suivie de `/`, `?` ou de rien, comme R-FORUMREPLY-03 ; sinon il est écarté, `out-of-scope`.
- R-SOURCEVISIT-24 : un fil ignoré est écarté, `ignored`, même avec de nouvelles réponses ; un fil dont une tâche de réponse, ajoutée ou créée à la main, est `published` (après la confirmation `published` de `forum-reply`) ou `skipped` est écarté, `answered`. Une tâche passée « à reprendre demain » reste `open` et n'écarte rien. Les tâches d'un fil se lisent par `TaskQueue.byThread`.
- R-SOURCEVISIT-25 : un fil déposé deux fois, dans le même dépôt, dans un dépôt rejoué ou sous une autre forme d'URL de même clé, n'est rattaché qu'une fois à la visite ; titre, réponses et date du dernier message prennent la valeur du dernier dépôt ; un état déjà décidé ne change pas.
- R-SOURCEVISIT-26 : état affiché d'un fil rattaché : `in-session` quand il est `spotted` et que `byThread` rend une tâche `open`, sinon son état stocké (`spotted`, `added`, `ignored`).
- R-SOURCEVISIT-41 : `thread-add` part d'un fil `spotted` ; dans une transaction, il est refusé `task-exists`, avec l'identifiant de la tâche, si `byThread` rend une tâche `open` ou `published` ; sinon il crée la tâche `reply` par `TaskQueue.create` (URL du fil, site et clé du lieu de la source), la note sur le fil et passe le fil à `added`. Un second `thread-add`, double clic compris, est refusé `not-spotted` et ne crée rien.
- R-SOURCEVISIT-42 : `thread-ignore` passe un fil `spotted` à `ignored`, pour toutes les visites suivantes de la source ; aucun retour à `spotted`.
- R-SOURCEVISIT-43 : une tâche de réponse née d'une visite rend `origin` (source et visite) ; une tâche créée à la main rend `null`.
- R-SOURCEVISIT-44 : les actions sur les fils sont refusées `task-not-open` sur une visite fermée ; un fil `spotted` laissé à la fermeture reste `spotted` au niveau de la source, et un dépôt d'une visite suivante le rattache de nouveau.
- R-SOURCEVISIT-61 : `visit-done` ferme la tâche à l'état `done` par `TaskQueue.finish` et date `lastVisitOn` à `today`, qu'un dépôt ait eu lieu ou non.
- R-SOURCEVISIT-62 : `task-skip` d'une visite avec une raison autre que `tomorrow` la passe à `skipped` avec sa raison par `TaskQueue.skip` et date `lastPassedOn` à `today`, dans la même transaction ; `lastVisitOn` ne bouge pas.
- R-SOURCEVISIT-63 : `task-skip` d'une visite avec `tomorrow` la laisse `open` avec le `snoozedUntil` de `forum-reply`, hors de la file jusqu'au lendemain, avec ses fils rattachés et leurs états ; aucune date de la source ne bouge.
- R-SOURCEVISIT-64 : sans dépôt ni action, la tâche reste ouverte : rien n'est daté, aucune tâche de réponse n'est créée.
- R-SOURCEVISIT-81 : les sources sont déclarées dans la section `sources` du fichier de seed de `forum-reply` ; au démarrage, après les sites et les lieux, `loadSeed` crée les sources manquantes, met à jour rubriques et site des existantes, garde leur cadence et leurs dates. Une clé de lieu ou un site absents du fichier font refuser le démarrage, l'entrée nommée.
- R-SOURCEVISIT-101 : une tâche `visit` suit la planche « visiter une source » : fiche de la source, cadence modifiable, fils repérés avec « ouvrir », « ajouter à la session » et « ignorer », « lancer la visite » (`task-open`) ; ⌃P y poste `visit-done`, ⌃S propose les raisons de la visite (`forum-asleep`, `visited-this-week`, `tomorrow`). Après `task-open`, l'UI relit la tâche toutes les 2 secondes, comme R-FORUMREPLY-125.

### Acceptance Criteria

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

## Parties manuelles

Claude in Chrome ne se teste pas par un agent automatique. QA manuelle de Nicolas, non faite, listée dans `apps/ninja/README.md` : l'ouverture des rubriques et la lecture des fils des 7 derniers jours sur un forum réel, le réveil de Claude Code sur « lancer la visite » et le préchargement de la tâche suivante, l'UI dans un vrai navigateur.

## Décisions

- 2026-12-04 — soumise avec 410 tests verts sur un Postgres de test ; `server/seed.json` livré avec `sources: []`. Why: les sources sont à écrire par Nicolas.

## Documentation updates

- create la description de la visite d'une source dans `apps/ninja/ninja.archi.md` — why: contrat des faits que l'API porte ; le fichier n'existe pas, docman n'écrit pas d'archi
- changed l'usage de Ninja (visite, cadence, seed des sources, routes) dans `apps/ninja/README.md`
- created la liste des vérifications manuelles de la visite dans `apps/ninja/README.md`

## Dependencies

- Dep 1: `forum-reply`, la file de tâches, la tâche « répondre à un fil » et le passage avec raison, lifted
