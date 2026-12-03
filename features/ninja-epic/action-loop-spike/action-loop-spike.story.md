---
lastUpdate: '2026-12-03'
feature: action-loop-spike
infix: ACTIONLOOP
status: ACTIVE
reintegration: '2026-12-03'
---

# Story : Spike de la boucle d'actions, de l'action de Nicolas au navigateur piloté

## Story

En tant qu'éditeur qui veut qu'un site me conduise sur un fil avec Claude, je veux qu'une action déposée sur un serveur minimal réveille Claude Code, qui ouvre une URL dans Chrome, afin de savoir, avant d'écrire la moindre interface, que la boucle de long-poll tient.

## Contexte & objectif

Toute la valeur de Ninja repose sur Claude Code qui se réveille sur un `curl` en long-poll et pilote Chrome avec Claude in Chrome. Si cela échoue, le reste de l'epic change (décision structurante du 2026-12-03). Ce spike prouve la boucle seule : un serveur Fastify minimal, une action `open-url`, Claude Code qui se réveille et ouvre l'URL. C'est une expérience jetable, pas une première version du produit.

Le spike vit à plat dans `apps/ninja` (un `package.json` `@robusta/ninja` calqué sur `apps/api`, Fastify 5, vitest) ; `ninja-skeleton` le déplace ensuite sous `server`. Il reste minimal : pas d'UI, pas de Postgres (les actions vivent en mémoire), pas de Dockerfile, pas d'auth, usage local seulement. Le serveur écoute sur `127.0.0.1`, port et échéance du long-poll par configuration. Le squelette est la story `ninja-skeleton`, l'auth `ninja-deploy`.

Ce qu'un agent automatisé ne peut pas tester (une vraie session Chrome, un vrai réveil de Claude Code) est la QA manuelle de Nicolas, ci-dessous. Le côté serveur et le contrat du long-poll se testent automatiquement, avec une échéance courte en test.

## QA manuelle (Nicolas)

- Réveil : Claude Code garde en arrière-plan une boucle shell, fournie par le README, qui relance `curl` sur `GET /api/actions?after=<id>` et ne se termine que sur une réponse contenant une action. Une échéance à vide relance sans réveiller Claude Code (sinon un réveil toutes les 25 s, pour rien, en jetons). Une action déposée termine la boucle et Claude Code se réveille sans qu'on lui écrive.
- Chrome : Claude Code ouvre l'URL de l'action dans Chrome avec Claude in Chrome, dans un onglet qu'il pilote. On note si Claude in Chrome demande une autorisation par site : la boucle n'est alors plus sans surveillance.
- Délai : on note le temps entre le dépôt de l'action et l'ouverture de l'URL. Le verdict est celui de Nicolas ; le préchargement de la tâche suivante masquera ce délai, mais il doit rester d'un ordre supportable.
- Boucle : après le réveil, Claude Code relance la boucle avec le dernier identifiant reçu ; une seconde action le réveille de la même façon, sans perte ni doublon. Une action déposée pendant que Claude Code agit dans Chrome est rendue aussitôt à la relance (AC-ACTIONLOOP-2).
- Retour : Claude Code poste un résultat en REST et le serveur le garde ; Nicolas le relit par `GET /api/tasks/{id}/results`.

## Acceptance Criteria

Testés automatiquement (serveur) :

- AC-ACTIONLOOP-1 : Given aucune action au-delà de `after`, When un client appelle `GET /api/actions?after=<id>`, Then la requête reste ouverte, et dès qu'une action est déposée par `POST /api/actions` elle répond avec cette action
- AC-ACTIONLOOP-2 : Given des actions d'identifiant supérieur à `after` déjà déposées, When un client appelle `GET /api/actions?after=<id>`, Then la réponse est immédiate et liste, dans l'ordre, exactement ces actions, jamais celles d'identifiant inférieur ou égal ; `after=0` rend tout l'historique
- AC-ACTIONLOOP-3 : Given une action `open-url` valide, When l'UI ou un test la dépose par `POST /api/actions`, Then le serveur lui attribue un identifiant strictement croissant et la renvoie ; une action sans type connu ou dont l'URL n'est pas absolue en `http` ou `https` (`javascript:`, `file:`…) est refusée et rien n'est stocké
- AC-ACTIONLOOP-4 : Given aucune action n'arrive avant l'échéance du long-poll (25 secondes par défaut, réglable par configuration), When l'échéance est atteinte, Then la requête se termine par une réponse vide valide, que le client relance avec le même `after`
- AC-ACTIONLOOP-5 : Given Claude Code qui a déposé un ou plusieurs résultats par `POST /api/tasks/{id}/results`, When on les relit par `GET /api/tasks/{id}/results`, Then ils sont là, rattachés à leur action et rendus dans l'ordre de dépôt
- AC-ACTIONLOOP-6 : Given les cas limites, When ils sont rejoués, Then deux clients en attente reçoivent la même action ; deux actions déposées dans le même instant reçoivent deux identifiants distincts et sortent dans l'ordre ; un client qui se déconnecte pendant l'attente ne perd aucune action et ne laisse aucune attente orpheline ; un `after` absent ou non numérique est refusé ; un `after` supérieur au dernier identifiant (serveur redémarré, identifiants repartis de 1) attend sans erreur, et le README dit de repartir de `after=0`

Testé à la main :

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

## Documentation updates

- create `apps/ninja/README.md` — why: expliquer comment lancer le spike, la boucle shell du `curl` de Claude Code, le départ à `after=0` après un redémarrage, et consigner le verdict de Nicolas avec les risques observés (réveil de Claude Code, autorisation par site de Claude in Chrome, délai)
- create `apps/ninja/ninja.archi.md` — why: première description de l'app et de sa boucle d'actions

## Dependencies

Aucune dépendance. Le spike précède `ninja-skeleton`.
