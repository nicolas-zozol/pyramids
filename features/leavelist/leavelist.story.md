---
lastUpdate: '2026-11-30'
feature: leavelist
infix: LEAVELIST
status: SUBMITTED
statusDate: '2026-11-30'
commit: '47981c7'
reintegration: '2026-11-30'
---

# Story : Quitter la liste d'attente Rooftop depuis une page du site, et la page de confidentialité

## Story

En tant qu'inscrit à la liste d'attente de Rooftop, je veux saisir mon adresse sur une page du site pour sortir de la liste, et lire ce que Robusta Build stocke de moi, afin de tenir la promesse de la popup. En tant que Robusta Build, je veux publier ces deux pages dans les trois Locales, afin de mettre la popup en ligne.

## Contexte & objectif

La popup promettait de quitter la liste et renvoyait vers une page de confidentialité qui n'existaient pas. L'inscrit tape désormais son adresse sur une page de départ, dans les trois Locales, et n'importe qui peut retirer une adresse (risque accepté). Résout FIX-JOINLIST-1, -2 et -3.

## Livré

### Requirements

- R-LEAVELIST-01 : `waitlistRoutes` enregistre `POST /waitlists/<liste>/leave` pour chaque liste : un corps qui n'est pas un objet → 400 ; sinon `leaveByAddress(body.email)`, `left` → 200 `{ "status": "left" }`, `wrong-address` → 422 `{ "error": "wrong-address" }`. Les autres champs du corps ne sont pas lus.
- R-LEAVELIST-02 : `leaveByAddress` partage la normalisation de `join` ; invalide → `wrong-address` sans requête SQL ; valide → supprime la ligne (`list`, adresse) de `waitlist_entry` et répond `left`, ligne présente ou non ; `waitlist_quarantine` n'est jamais touchée.
- R-LEAVELIST-03 : une adresse retirée, inconnue, déjà retirée ou seulement en quarantaine reçoit la même réponse, statut, corps et en-têtes.
- R-LEAVELIST-04 : R-JOINLIST-21 à R-JOINLIST-24 valent pour la nouvelle route : origine, taille, type, corps illisible, aucun `Set-Cookie`, journaux sans adresse.
- R-LEAVELIST-05 : la route par jeton, la colonne `leave_token` et les migrations restent inchangées.
- R-LEAVELIST-21 : `WaitlistClient.leave` et `LeaveResult` suivent le bloc du package `waitlist` du site, exportés par `src/waitlist/index.ts`.
- R-LEAVELIST-22 : le schéma d'URL gagne `UrlScheme.sitePages`, le type `site-page` et `sitePages(scheme)` ; `buildUrl` et `parseUrl` le lisent et l'écrivent ; `urlScheme.sitePages` vaut `['leave', 'privacy']`.
- R-LEAVELIST-23 : la liste du prérendu, le contrôle de la table des routes, le sitemap et les counterparts comptent les pages du site ; `counterpartsOf`, `versionsOf`, `articlesListedBy` et `isIndexable` traitent `site-page` selon le bloc Static.
- R-LEAVELIST-24 : `src/routes/{-$locale}/leave.tsx` et `privacy.tsx` prennent tête et composant du package `privacy` ; `routeTree.gen.ts` est régénéré.
- R-LEAVELIST-25 : la page de départ a cinq états, `idle`, `sending`, `wrong-address`, `failed`, `left`. `sending` rend le bouton `disabled` : un double clic n'envoie qu'une requête. Une adresse que `input.validity` refuse passe à `wrong-address` sans requête. `failed` garde l'adresse et affiche la ligne de nouvel essai ; toute saisie efface `wrong-address` et `failed`. `left` remplace le formulaire par la confirmation `leave.done`, focalisée, la même pour toute adresse.
- R-LEAVELIST-26 : la page de confidentialité suit l'ordre du bloc Static, dans un `article.sk-article` ; elle nomme le site Robusta Build et jamais une personne ; son contact vient de `useContactEmail` ; elle renvoie vers la page de départ de sa Locale.
- R-LEAVELIST-27 : `WaitlistPopup` prend `privacyUrl` du package `privacy` ; `privacyHref` disparaît ; le lien de la popup garde ses trois chemins.
- R-LEAVELIST-28 : `PrivacyCopy` et `LeaveCopy` existent en `en`, `fr`, `es`, titres et descriptions distincts de toute autre page de la même langue.
- R-LEAVELIST-29 : l'agent qui code rédige les textes de confidentialité des trois Locales à partir de la note de la popup (`form.note`, `form.promises`) et de AC-LEAVELIST-5, sans promesse au-delà : inscription et jeton gardés jusqu'au départ ou à l'envoi du message d'ouverture de Rooftop (D3), soumissions piégées gardées sans limite avec date, adresse et contenu du leurre, que le départ ne purge pas. Nicolas relit les trois textes après le run, avant tout push (Dep 3 de la story).
- R-LEAVELIST-30 : aucune règle CSS ajoutée ni feuille nouvelle ; `rb-compound.css` à l'empreinte `65e6cbc444c3`.
- R-LEAVELIST-31 : `EXPECTED_PAGES` vaut `[]` ; `check-seo.spec.ts` le vérifie, et vérifie qu'un lien vers une page non construite, `/privacy` compris, reste un défaut.
- R-LEAVELIST-41 : `features/leavelist/prompt-design-leavelist-2026-11-30.md` dit à Claude Design, selon le skill `claude-design` section « The code changed first », ce que le code a fait d'abord : les pages de départ et de confidentialité, faites de `.sk-article`, `.sk-field` et `.sk-btn` sans règle neuve, leurs états, et le lien de confidentialité de la popup qui mène désormais à une page construite. Le fichier n'est jamais envoyé.
- R-LEAVELIST-42 : une fois les tests de `apps/api`, ceux du site, le test de bout en bout et la build passés, la ligne `- Fixed:` de FIX-JOINLIST-1 et de FIX-JOINLIST-2 dans `features/joinlist/joinlist.fix.md` est remplie avec la date et la story `leavelist`.
- R-LEAVELIST-61 : les tests de `apps/api` couvrent la route et `leaveByAddress` par vitest, `buildServer` et `inject`, sur le Postgres du `docker-compose.yml`, et cherchent l'adresse dans le flux capturé du logger.
- R-LEAVELIST-62 : le test de bout en bout vit dans `apps/robusta-build/e2e`, sur la configuration de joinlist (site sur 4173, API sur 8787, base lue par `pg`). L'adresse est inscrite par un appel direct à `POST /waitlists/rooftop`, puis retirée par le vrai formulaire de la page de départ, dans chaque Locale ; il vérifie la base, les hôtes contactés (`localhost:4173`, `localhost:8787`) et l'absence de cookie.
- R-LEAVELIST-63 : les specs du site couvrent `leave` du client, les états de la page de départ, le markup des deux pages dans les trois Locales (confirmation identique, `.sk-article`, lien de départ, aucun nom de personne dans le HTML prérendu), les têtes, l'aller-retour du schéma d'URL, `isIndexable`, `check-seo` et `check-route-table`.

### Acceptance Criteria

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

- changed `business-rules.md` : BR-ROBUSTA-3
- changed `ubiquitous-language.md` : page de départ, « Jeton de sortie »
- changed `apps/api/README.md` et `apps/api/api.archi.md` : la route de départ par adresse
- changed `apps/robusta-build/README.md`, `robusta-build.archi.md` et `url-scheme.archi.md` : pages de départ et de confidentialité, `leave` du package `waitlist`, `sitePages`
- changed `features/joinlist/joinlist.fix.md` : `Fixed:` de FIX-JOINLIST-1, -2 et -3
- change `features/joinlist/joinlist.story.md` et `joinlist.design.md` : la dernière clause de AC-JOINLIST-8 et la sortie « jamais par adresse » renvoient à cette story

## Dependencies

- Dep 1: l'app `api` redéployée avec la route de départ avant la mise en ligne du site, sur la recette puis en production (commande `apps/api/deploy/deploy.sh`, story api-deploy)
- Dep 2: la popup ne se met en ligne qu'avec ces deux pages
- Dep 3: les trois textes de confidentialité, qui engagent Robusta Build sur la conservation, sont relus par un humain avant la mise en ligne
