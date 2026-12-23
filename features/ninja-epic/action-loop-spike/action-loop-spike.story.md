---
lastUpdate: '2026-12-03'
feature: action-loop-spike
infix: ACTIONLOOP
status: SUBMITTED
statusDate: '2026-12-03'
commit: 'b3d5e4b'
reintegration: '2026-12-03'
---

# Story : Spike de la boucle d'actions, de l'action de Nicolas au navigateur piloté

## Story

En tant qu'éditeur qui veut qu'un site me conduise sur un fil avec Claude, je veux qu'une action déposée sur un serveur minimal réveille Claude Code, qui ouvre une URL dans Chrome, afin de savoir, avant d'écrire la moindre interface, que la boucle de long-poll tient.

## Contexte & objectif

Toute la valeur de Ninja repose sur Claude Code qui se réveille sur un `curl` en long-poll et pilote Chrome. Le spike prouve la boucle seule : un serveur Fastify minimal dans `apps/ninja`, des actions `open-url` en mémoire, sur `127.0.0.1`, sans UI, Postgres ni auth. C'est une expérience jetable, que `ninja-skeleton` déplace ensuite sous `server`.

Le côté serveur est livré et testé (53 tests verts). La QA manuelle de Nicolas (AC-ACTIONLOOP-7) reste à faire.

## QA manuelle (Nicolas)

- Réveil : Claude Code garde en arrière-plan une boucle shell, fournie par le README, qui relance `curl` sur `GET /api/actions?after=<id>` et ne se termine que sur une réponse contenant une action. Une échéance à vide relance sans réveiller Claude Code (sinon un réveil toutes les 25 s, pour rien, en jetons). Une action déposée termine la boucle et Claude Code se réveille sans qu'on lui écrive.
- Chrome : Claude Code ouvre l'URL de l'action dans Chrome avec Claude in Chrome, dans un onglet qu'il pilote. On note si Claude in Chrome demande une autorisation par site : la boucle n'est alors plus sans surveillance.
- Délai : on note le temps entre le dépôt de l'action et l'ouverture de l'URL. Le verdict est celui de Nicolas ; le préchargement de la tâche suivante masquera ce délai, mais il doit rester d'un ordre supportable.
- Boucle : après le réveil, Claude Code relance la boucle avec le dernier identifiant reçu ; une seconde action le réveille de la même façon, sans perte ni doublon. Une action déposée pendant que Claude Code agit dans Chrome est rendue aussitôt à la relance (AC-ACTIONLOOP-2).
- Retour : Claude Code poste un résultat en REST et le serveur le garde ; Nicolas le relit par `GET /api/tasks/{id}/results`.

## Delivered

### Requirements

- R-ACTIONLOOP-01 : `POST /api/actions` enregistre une action `open-url` dont l'`url` se lit par `new URL` avec le protocole `http:` ou `https:`, et répond 201 avec l'`Action` ; tout autre corps répond 400 et n'enregistre rien.
- R-ACTIONLOOP-02 : chaque action reçoit un `id` entier à partir de 1, strictement croissant dans l'ordre d'enregistrement, et un `createdAt` ISO 8601 en UTC ; l'`url` est gardée telle que reçue, les champs en trop ignorés.
- R-ACTIONLOOP-21 : `GET /api/actions` exige un `after` fait de chiffres décimaux, entier sûr ; sinon 400.
- R-ACTIONLOOP-22 : s'il existe des actions d'`id` supérieur à `after`, la réponse est immédiate et les liste toutes, par `id` croissant.
- R-ACTIONLOOP-23 : sinon la requête attend ; une publication réveille toutes les attentes ouvertes, chacune répond avec les actions au-delà de son `after`, et aucune publication n'est perdue entre la lecture et la mise en attente.
- R-ACTIONLOOP-24 : à l'échéance, la réponse est 200 avec le corps exact `{"actions":[]}`.
- R-ACTIONLOOP-25 : un client qui se déconnecte pendant l'attente libère son attente et son minuteur, sans perdre d'action pour le client suivant.
- R-ACTIONLOOP-26 : la fermeture du serveur répond `{"actions":[]}` à chaque attente ouverte.
- R-ACTIONLOOP-41 : `POST /api/tasks/{id}/results` garde toute valeur JSON rattachée à l'action `id` et répond 201 avec l'`ActionResult` ; 404 si `id` n'est l'identifiant d'aucune action.
- R-ACTIONLOOP-42 : `GET /api/tasks/{id}/results` rend les résultats de l'action dans l'ordre de dépôt, `[]` s'il n'y en a aucun ; 404 si `id` n'est l'identifiant d'aucune action.
- R-ACTIONLOOP-61 : le serveur écoute sur `127.0.0.1`, jamais sur une autre adresse ; le port et l'échéance se lisent dans `PORT` (8080) et `LONG_POLL_TIMEOUT_MS` (25000).
- R-ACTIONLOOP-62 : une variable refusée arrête le démarrage avec le code 1 et une ligne sur stderr qui nomme la variable, sans sa valeur.
- R-ACTIONLOOP-63 : une route `/api/*` inconnue répond 404 `{ "error": "not-found" }`.
- R-ACTIONLOOP-64 : le stockage n'est atteint que par `ActionStore` ; `http` ne connaît que `ActionLoop`.

### Acceptance Criteria

- AC-ACTIONLOOP-1 : Given aucune action au-delà de `after`, When un client appelle `GET /api/actions?after=<id>`, Then la requête reste ouverte, et dès qu'une action est déposée par `POST /api/actions` elle répond avec cette action
- AC-ACTIONLOOP-2 : Given des actions d'identifiant supérieur à `after` déjà déposées, When un client appelle `GET /api/actions?after=<id>`, Then la réponse est immédiate et liste, dans l'ordre, exactement ces actions, jamais celles d'identifiant inférieur ou égal ; `after=0` rend tout l'historique
- AC-ACTIONLOOP-3 : Given une action `open-url` valide, When l'UI ou un test la dépose par `POST /api/actions`, Then le serveur lui attribue un identifiant strictement croissant et la renvoie ; une action sans type connu ou dont l'URL n'est pas absolue en `http` ou `https` (`javascript:`, `file:`…) est refusée et rien n'est stocké
- AC-ACTIONLOOP-4 : Given aucune action n'arrive avant l'échéance du long-poll (25 secondes par défaut, réglable par configuration), When l'échéance est atteinte, Then la requête se termine par une réponse vide valide, que le client relance avec le même `after`
- AC-ACTIONLOOP-5 : Given Claude Code qui a déposé un ou plusieurs résultats par `POST /api/tasks/{id}/results`, When on les relit par `GET /api/tasks/{id}/results`, Then ils sont là, rattachés à leur action et rendus dans l'ordre de dépôt
- AC-ACTIONLOOP-6 : Given les cas limites, When ils sont rejoués, Then deux clients en attente reçoivent la même action ; deux actions déposées dans le même instant reçoivent deux identifiants distincts et sortent dans l'ordre ; un client qui se déconnecte pendant l'attente ne perd aucune action et ne laisse aucune attente orpheline ; un `after` absent ou non numérique est refusé ; un `after` supérieur au dernier identifiant (serveur redémarré, identifiants repartis de 1) attend sans erreur, et le README dit de repartir de `after=0`
- AC-ACTIONLOOP-7 : Given Claude Code qui garde la boucle `curl` en arrière-plan, When Nicolas dépose une action `open-url`, Then Claude Code se réveille et ouvre l'URL dans Chrome, puis se remet en attente ; une échéance à vide ne le réveille pas (QA manuelle ci-dessus)

## Boundaries

```
  Claude Code ──(HTTP)──→ app ninja [new: action-loop-spike]
  testeur / curl ──(HTTP)──→ app ninja
```

Rien ne dépend de l'app ; elle ne dépend d'aucun module.

### HTTP API of app `ninja` — new

Client code : Claude Code, et un test qui joue l'UI. Spike seulement, sans auth, écoute sur `127.0.0.1` ; l'API complète est précisée par les stories suivantes.

- `GET /api/actions?after=<id>` : long-poll. 200 avec `{ actions: Action[] }` quand au moins une action d'identifiant supérieur à `after` existe ; 200 avec `{ actions: [] }` à l'échéance ; 400 si `after` est absent ou non numérique.
- `POST /api/actions` : corps `{ type: 'open-url', url: string }`, `url` absolue en `http` ou `https`. 201 avec l'`Action` créée ; 400 sinon.
- `POST /api/tasks/{id}/results` : corps libre JSON. 201 ; 404 si l'identifiant ne correspond à aucune action.
- `GET /api/tasks/{id}/results` : 200 avec `{ results: ActionResult[] }` dans l'ordre de dépôt ; 404 si l'identifiant ne correspond à aucune action.

```ts
type Action = { id: number; type: 'open-url'; url: string; createdAt: string }
type ActionResult = { actionId: number; body: unknown; createdAt: string }
```

Dans l'app, une couture interne qui sert le squelette : le stockage en mémoire derrière une interface `ActionStore`, que `ninja-skeleton` remplace par Postgres. Elle est interne : seule l'API HTTP est publique.

## Decisions

- 2026-12-03 — AC-ACTIONLOOP-7 reste une QA manuelle de Nicolas, soumise sans verdict. Why: une vraie session Chrome et un vrai réveil de Claude Code ne se testent pas automatiquement.

## Documentation updates

- changed `apps/ninja/README.md` : commandes, variables, routes, boucle shell, départ à `after=0`, section de vérification manuelle d'AC-ACTIONLOOP-7 (verdict à consigner)
- create `apps/ninja/ninja.archi.md` — why: première description de l'app et de sa boucle d'actions (docman n'écrit pas les archi)
