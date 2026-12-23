---
lastUpdate: '2026-12-03'
feature: action-loop-spike
infix: ACTIONLOOP
---

# Brainstorm : Spike de la boucle d'actions

Participants: bsman (autonomous)

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Décision (autonome):** for review.

Source : `features/ninja-epic/action-loop-spike/action-loop-spike.story.md`. Référence Fastify : `apps/api` (Fastify 5, vitest, ESM).

---

## Challenge des Acceptance Criteria

Verdict par AC de la story :

- AC-ACTIONLOOP-1 : testable, suffisant, en langage métier. Le test attend la réponse d'un `GET` ouvert pendant qu'un `POST` dépose l'action.
- AC-ACTIONLOOP-2 : testable. Gagnerait à dire que `after=0` rend tout l'historique.
- AC-ACTIONLOOP-3 : testable, mais « URL invalide » n'est pas définie (voir OQ-ACTIONLOOP-5).
- AC-ACTIONLOOP-4 : testable avec une échéance réglable par configuration (l'OQ de la story fixe 25 s, il faut une valeur de test courte). Mais voir le cas « réveil à vide » ci-dessous : le critère décrit le serveur, pas ce qui réveille Claude Code.
- AC-ACTIONLOOP-5 : non testable tel quel. Aucune route ne relit un résultat : « on relit l'état du serveur » n'a pas de porte (OQ-ACTIONLOOP-1).
- AC-ACTIONLOOP-6 : testable, bien choisi. Le cas « client déconnecté » se vérifie aussi par l'absence d'attente orpheline côté serveur.
- AC-ACTIONLOOP-7 : manuel, borné par la QA de la story. Le verdict du délai reste celui de Nicolas.

Cas limites métier proposés à storyman :

- Given un `curl` de Claude Code qui se termine à vide à l'échéance, When il se termine, Then Claude Code n'est pas réveillé : seul un `curl` qui rapporte une action le réveille (OQ-ACTIONLOOP-2).
- Given une action déposée pendant que Claude Code agit dans Chrome, When il relance le `curl` avec le dernier identifiant, Then la réponse est immédiate et contient l'action (AC-ACTIONLOOP-2 sert de preuve ; à nommer dans la QA « Boucle »).
- Given le serveur redémarré (actions en mémoire, identifiants repartis de 1), When Claude Code relance avec un `after` supérieur au dernier identifiant, Then la requête attend sans erreur et le README dit de repartir de `after=0` (OQ-ACTIONLOOP-4).
- Given deux résultats postés pour la même action, When on les relit, Then les deux sont là, dans l'ordre (OQ-ACTIONLOOP-1).
- Given une URL `javascript:` ou `file:`, When l'action est déposée, Then elle est refusée (OQ-ACTIONLOOP-5).

---

## 1. Product Role

Problem : savoir si la boucle « action déposée, Claude Code réveillé, Chrome piloté » tient avant d'écrire une interface.

Décision (autonome) : c'est une expérience jetable de preuve de concept, pas une première version du produit. Elle n'est pas le squelette, n'a pas d'UI, pas de Postgres.

Rationale : l'epic décide qu'un échec change le reste ; le spike doit rester assez petit pour être jeté.

---

## 2. Target Audience

Décision (autonome) : Nicolas seul, sur sa machine, avec Claude Code et Chrome.

Rationale : usage local, sans auth ; aucun autre lecteur.

---

## 3. Core Problem

Problem : un chat ne peut pas se réveiller sur un événement ; l'epic parie sur un `curl` en arrière-plan qui se termine à l'arrivée d'une action.

Décision (autonome) : le spike prouve trois choses, dans l'ordre : le contrat du long-poll (automatique), le réveil de Claude Code, l'ouverture d'une URL dans Chrome (manuels).

Rationale : ce sont les trois maillons dont dépend toute la valeur de Ninja.

---

## 4. Unique Value Proposition

Options considérées :
- Long-poll REST : aucune dépendance, tient dans un `curl`.
- WebSocket ou SSE : un client plus lourd que `curl`, qu'un shell en arrière-plan ne tient pas aussi simplement.

Décision (autonome) : long-poll REST, comme l'epic.

Rationale : seule option que Claude Code tient avec un processus d'arrière-plan sans code client.

---

## 5. Functional Scope

Dedans : `GET /api/actions`, `POST /api/actions`, `POST /api/tasks/{id}/results` (plus la relecture des résultats, OQ-ACTIONLOOP-1), actions en mémoire, README du `curl`.

Dehors : UI, Postgres, Dockerfile, auth, déploiement, tout autre type d'action que `open-url`, nettoyage de la mémoire.

Décision (autonome) : périmètre de la story, sans ajout.

Rationale : le squelette et l'auth ont leurs stories.

---

## 6. Core Features

### Feature : Dépôt d'une action

Capability : `POST /api/actions` valide `open-url`, attribue un identifiant strictement croissant.

Acceptance Criteria : AC-ACTIONLOOP-3, AC-ACTIONLOOP-6 (identifiants distincts)
- Proposé à storyman : Given une URL en `javascript:`, When elle est déposée, Then 400 et rien n'est stocké.

Test Approach : tests vitest sur `app.inject`, sans réseau.

---

### Feature : Long-poll

Capability : `GET /api/actions?after=<id>` répond tout de suite s'il y a des actions plus récentes, sinon attend jusqu'à l'arrivée d'une action ou l'échéance.

Acceptance Criteria : AC-ACTIONLOOP-1, 2, 4, 6
- Proposé à storyman : Given un `after` supérieur au dernier identifiant, When le client attend, Then aucune erreur et la prochaine action de plus grand identifiant le réveille.

Test Approach : tests vitest avec échéance courte par configuration ; un test à deux clients en attente ; un test où le client ferme sa connexion, puis une action arrive et un nouveau client la reçoit.

---

### Feature : Résultats

Capability : Claude Code dépose ce qu'il a fait, le serveur le garde rattaché à l'action.

Acceptance Criteria : AC-ACTIONLOOP-5 (à compléter par une route de lecture)
- Proposé à storyman : Given une action et deux résultats postés, When on les relit, Then ils sont rendus dans l'ordre de dépôt.

Test Approach : tests vitest sur `app.inject` : 201, 404 sur identifiant inconnu, relecture.

---

### Feature : Réveil de Claude Code et ouverture dans Chrome

Capability : un `curl` d'arrière-plan qui ne se termine que sur une action ; Claude Code s'y réveille, ouvre l'URL avec Claude in Chrome, poste son résultat, relance.

Acceptance Criteria : AC-ACTIONLOOP-7

Test Approach : QA manuelle de Nicolas, listée dans la story : réveil, Chrome, délai, boucle, retour. Aucun test automatique ne peut la remplacer.

---

## 7. Critical Edge Cases

Voir « Challenge des Acceptance Criteria ». Les deux plus lourds :

- Le réveil à vide : un `curl` simple se termine à chaque échéance (25 s) et réveillerait Claude Code toutes les 25 s pour rien, avec le coût en jetons que cela porte.
- Le redémarrage du serveur : mémoire vidée, identifiants repartis de 1.

Décision (autonome) : les deux sont traités par OQ-ACTIONLOOP-2 et OQ-ACTIONLOOP-4.

Rationale : le premier peut ruiner le spike sans que le serveur y soit pour rien.

---

## 8. Non-Functional Constraints

- Sécurité : aucune auth, donc écoute sur `127.0.0.1` seulement (OQ-ACTIONLOOP-6).
- Performance : aucune cible chiffrée ; le délai est le verdict de Nicolas.
- Coût : le réveil à vide (axe 7) est le seul coût qui compte.
- Conformité : néant.

Décision (autonome) : pas de cible de performance dans le spike.

Rationale : la story réserve le verdict du délai à Nicolas.

---

## 9. External Dependencies

- Claude Code : tâche d'arrière-plan qui réveille la session à sa fin.
- Claude in Chrome : l'extension et ses autorisations de site.
- Fastify 5 et vitest, déjà dans `apps/api`.

Décision (autonome) : aucune dépendance nouvelle hors de ce qu'`apps/api` emploie.

Rationale : la logique en mémoire n'a pas besoin de plus.

---

## 10. Major Risks

- Claude Code ne se réveille pas sur la fin d'une tâche d'arrière-plan, ou pas de façon fiable : c'est la raison d'être du spike ; un échec est un résultat.
- Claude in Chrome demande une autorisation par site : la boucle n'est plus sans surveillance. À noter pendant la QA.
- Réveil à vide : voir axe 7.
- Fuite d'attentes : une requête fermée par le client doit libérer son attente.

Décision (autonome) : les risques sont écrits dans le README du spike, à côté du verdict de Nicolas.

Rationale : le spike sert à les observer.

---

## 11. Boundaries

```
  Claude Code ──(HTTP)──→ app ninja [new: action-loop-spike]
  testeur / curl ──(HTTP)──→ app ninja
```

Direction : rien ne dépend de l'app ; elle ne dépend d'aucun module.

Dans l'app, une couture interne qui sert le squelette : le stockage en mémoire derrière une interface, que `ninja-skeleton` remplace par Postgres (AC-NINJASKELETON-2).

### HTTP API of app `ninja` — new

Client code : Claude Code, un test qui joue l'UI.

- `GET /api/actions?after=<id>` : long-poll. 200 `{ actions }`, vide à l'échéance ; 400 si `after` manque ou n'est pas numérique.
- `POST /api/actions` : `{ type: 'open-url', url }`. 201 avec l'`Action` ; 400 sinon.
- `POST /api/tasks/{id}/results` : JSON libre. 201 ; 404 sans action.
- `GET /api/tasks/{id}/results` : nouveau, voir OQ-ACTIONLOOP-1. 200 `{ results }` ; 404 sans action.

```ts
type Action, ActionResult

interface ActionStore {
  /** assigns the next increasing id */
  add(action: NewAction): Action;
  listAfter(after: number): Action[];
  /** resolves on the next action above after, or null at the timeout */
  waitAfter(after: number, timeoutMs: number): Promise<Action[]>;
  addResult(actionId: number, body: unknown): ActionResult | undefined;
  resultsOf(actionId: number): ActionResult[] | undefined;
}
```

`ActionStore` est interne à l'app : seule l'API HTTP est publique. Aucun nom existant à reprendre dans le code (`apps/ninja` n'existe pas).

---

## Open Questions & Gaps

---

## Next Steps

- `rbc:storyman update action-loop-spike avec brainstorm` : reprendre la route de lecture des résultats, la boucle shell, la définition d'URL valide et les cas limites ci-dessus dans les AC.
- designman : `apps/ninja` à plat, échéance du long-poll réglable par configuration, `ActionStore` en mémoire.
- QA manuelle de Nicolas : réveil, Chrome, délai, boucle, retour ; noter si Claude in Chrome demande une autorisation par site.
