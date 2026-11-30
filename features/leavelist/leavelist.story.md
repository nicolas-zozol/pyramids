---
lastUpdate: '2026-11-30'
feature: leavelist
infix: LEAVELIST
status: ACTIVE
reintegration: '2026-11-30'
---

# Story : Quitter la liste d'attente Rooftop depuis une page du site, et la page de confidentialité

## Story

En tant qu'inscrit à la liste d'attente de Rooftop, je veux saisir mon adresse sur une page du site pour sortir de la liste, et lire ce que Robusta Build stocke de moi, afin de tenir la promesse de la popup. En tant que Robusta Build, je veux publier ces deux pages dans les trois Locales, afin de mettre la popup en ligne.

## Contexte & objectif

La note de la popup promet de pouvoir quitter la liste et renvoie vers une page de confidentialité. Ni l'une ni l'autre n'existent : la sortie par jeton n'a aucun chemin jusqu'au visiteur, puisque joinlist n'envoie aucun email. Cette story résout FIX-JOINLIST-1 et FIX-JOINLIST-2 de `features/joinlist/joinlist.fix.md`.

Arbitrage de Nicolas, 2026-11-30 : l'inscrit tape son adresse sur une page de départ, et l'API retire cette adresse. N'importe qui peut retirer une adresse : risque accepté pour une liste d'attente. Cela remplace la règle de joinlist « on sort par jeton, jamais par adresse ».

Hors périmètre : envoi d'emails, limite de débit, double opt-in, texte de la popup, purge de la quarantaine, purge de la liste après l'envoi du message d'ouverture (story ultérieure).

## Acceptance Criteria

- AC-LEAVELIST-1 : Given une adresse inscrite à la liste Rooftop et la page de départ d'une Locale, When l'inscrit tape son adresse et envoie, Then l'adresse n'est plus dans la liste et la page confirme le départ ; un test de bout en bout (Playwright) qui passe par le vrai formulaire, le site construit et l'API sur le Postgres local le retrouve absente de la base
- AC-LEAVELIST-2 : Given une adresse inconnue, déjà retirée, ou saisie à la casse et aux espaces près, When elle est envoyée à la page de départ, Then le statut, le corps de la réponse et la confirmation affichée sont les mêmes que pour une adresse retirée, rien d'autre n'est retiré, aucune adresse n'apparaît dans les journaux, et rien de visible ne distingue une adresse connue d'une inconnue (même texte, dans chacune des trois Locales) ; une adresse inscrite `Ann@Example.com` et saisie `  ann@example.com ` est retirée
- AC-LEAVELIST-3 : Given une adresse vide ou mal formée, ou une API injoignable, When le visiteur envoie, Then l'adresse invalide est refusée sans rien retirer, et une API injoignable laisse l'adresse saisie avec une ligne de nouvel essai, comme la popup
- AC-LEAVELIST-4 : Given les trois Locales, When on lit la build, Then la page de départ existe en `en` (sans préfixe), `fr` et `es`, est `noindex` dans toute build, ne pose aucun cookie, ne charge aucun script externe (BR-ROBUSTA-2), et la page de confidentialité y renvoie ; la page de confidentialité est indexable en build de production
- AC-LEAVELIST-5 : Given `/privacy`, `/fr/privacy` et `/es/privacy`, When on les lit, Then chacune dit ce qui est stocké en trois lignes, une par catégorie avec sa durée (l'inscription, gardée jusqu'à ce que l'inscrit quitte la liste ou que le message d'ouverture de Rooftop soit envoyé ; le jeton de sortie ; les soumissions piégées par le champ leurre, gardées pour toujours avec leur date, leur adresse et le contenu du leurre), plus une ligne disant que les journaux de l'API ne contiennent aucune adresse, pourquoi on stocke, comment quitter la liste, que n'importe qui peut retirer une adresse, et le contact pour toute autre demande (voir la quarantaine, en demander la suppression) ; le site s'y nomme Robusta Build, jamais une personne ; le contact vient du mécanisme `use-contact-email` ; la page est dans la colonne `.sk-article` du design system, sans CSS neuve dans `rb-compound.css`
- AC-LEAVELIST-6 : Given la build et les tests, When on les lance, Then les tests de `apps/api`, ceux du site, le test de bout en bout et la build passent, `EXPECTED_PAGES` de `scripts/check-seo.mjs` est vidée avec son test (`check-seo.spec.ts`), un lien vers une page non construite fait toujours échouer la build, et `features/leavelist/prompt-design-leavelist-2026-11-30.md` existe, écrit selon le skill `claude-design` (section « The code changed first »), jamais envoyé
- AC-LEAVELIST-7 : Given les cas limites, When on les rejoue, Then un tiers qui tape l'adresse d'un autre la retire (risque accepté), et cet inscrit ne reçoit pas le message d'ouverture de Rooftop ; une adresse retirée puis réinscrite est de nouveau dans la liste ; une adresse qui n'est que dans la quarantaine reçoit la même confirmation et sa ligne de quarantaine reste ; sortir de la liste ne purge pas la quarantaine, que la page de confidentialité annonce sans limite ; une adresse d'une liste supprimée après l'envoi du message d'ouverture reçoit la même confirmation qu'une adresse inconnue ; un champ leurre rempli n'a pas de sens ici et n'est pas lu

## Boundaries

```
  visiteur ──→ app robusta-build [modified] ──HTTP──→ app api [modified]
                 pages leave, privacy                    │ SQL
                                                         ↓
                                                   Postgres (waitlist_entry)
```

### HTTP API of app `api` — modified

```
POST /waitlists/rooftop/leave
Content-Type: application/json
body    { "email": string }
200     adresse retirée, inconnue ou déjà retirée : même statut, même corps
422     adresse invalide
403 413 415 400   comme POST /waitlists/rooftop
```

`DELETE /waitlists/rooftop/{token}` : inchangée, ainsi que la colonne du jeton ; sans consommateur jusqu'à l'envoi d'emails portant un lien signé.

### library API of package `waitlist` in app `api` — modified

```ts
interface Waitlist {
  /** existante, par jeton, inchangée */
  leave(token: string): Promise<void>
  /** nouvelle : retire l'entrée d'une adresse normalisée ; une adresse inconnue n'est pas une erreur */
  leaveByAddress(email: string): Promise<LeaveOutcome>
}
```

Le nom de la méthode et le type `LeaveOutcome` sont au choix du design.

### library API of package `waitlist` in app `robusta-build` — modified

```ts
type LeaveResult = "left" | "wrong-address" | "failed"

interface WaitlistClient {
  /** envoie l'adresse telle que saisie ; "left" vaut aussi pour une adresse inconnue */
  leave(email: string): Promise<LeaveResult>
}
```

### Static API of app `robusta-build` — modified

Pages `/leave`, `/fr/leave`, `/es/leave` et `/privacy`, `/fr/privacy`, `/es/privacy`, avec leur texte dans `seopyramids.config.ts` ; `scripts/check-seo.mjs` : `EXPECTED_PAGES` vidée.

## Décisions

- 2026-11-30 — on sort de la liste en tapant son adresse sur une page de départ, jamais par jeton seul. Pourquoi : joinlist n'envoie aucun email, donc aucun lien ne porte de jeton ; risque d'un retrait par un tiers accepté pour une liste d'attente.
- 2026-11-30 — la route de départ par jeton et sa colonne restent inchangées jusqu'à l'envoi d'emails portant un lien signé.
- 2026-11-30 — l'adresse d'un inscrit est gardée jusqu'à ce qu'il quitte la liste ou que le message d'ouverture de Rooftop soit envoyé ; la story qui envoie ce message supprime la liste.
- 2026-11-30 — la page de départ est `noindex`, la page de confidentialité est indexable.

## Documentation updates

- change `business-rules.md` : BR-ROBUSTA-3 devient « une adresse sort d'une liste d'attente quand on la saisit sur la page de départ ; n'importe qui peut retirer une adresse »
- change `features/joinlist/joinlist.story.md` et `joinlist.design.md` : la dernière clause de AC-JOINLIST-8 et la sortie « jamais par adresse » renvoient à cette story
- change `features/joinlist/joinlist.fix.md` : `Fixed:` de FIX-JOINLIST-1 et FIX-JOINLIST-2, une fois les tests passés
- change `apps/api/README.md` et `apps/api/api.archi.md` : la route de départ par adresse
- change `apps/robusta-build/README.md` et `robusta-build.archi.md` : pages de départ et de confidentialité, `leave` du package `waitlist`
- change `ubiquitous-language.md` : page de départ ; « Jeton de sortie » dit que la sortie se fait par l'adresse saisie sur la page de départ, le jeton n'ayant pas de consommateur tant qu'aucun email ne porte de lien signé (la définition dit encore « jamais l'adresse »)

## Dependencies

- Dep 1: l'app `api` redéployée avec la route de départ avant la mise en ligne du site, sur la recette puis en production (dépôt d'infrastructure)
- Dep 2: la popup ne se met en ligne qu'avec ces deux pages
- Dep 3: les trois textes de confidentialité, qui engagent Robusta Build sur la conservation, sont relus par un humain avant la mise en ligne
