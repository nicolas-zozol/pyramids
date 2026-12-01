---
lastUpdate: '2026-12-01'
feature: micro-intro-visits
infix: HELLOVISITS
status: SUBMITTED
statusDate: '2026-12-01'
commit: 'd5e35d6'
reintegration: '2026-12-01'
---

# Story : Le bandeau « new here? » de la home disparaît à la quatrième visite

## Story

En tant que visiteur qui revient sur robusta.build, je veux que la home cesse de
m'expliquer ce qu'est le site une fois que je l'ai vue trois fois, sans qu'on me
demande quoi que ce soit. En tant que Robusta Build, je veux que ce choix se
fasse à la requête par deux cookies, sans script dans la page et sans bandeau de
consentement.

## Contexte & objectif

Une edge function Netlify lit `rb_visits` et `rb_seen` sur chaque `GET` de la
home, applique la règle pure du package `hello-visits` et sert l'une des deux
versions prérendues de la home de la Locale, avec ou sans bandeau, en posant les
cookies. Décidé par Nicolas (B.1) : aucun bandeau de cookies, aucun bouton,
aucune phrase sur la home. Handoff : `features/copywriting/prompt-code-micro-intro-2026-11-29.md`, partie B.

## Livré

### Exigences

- R-HELLOVISITS-01 : `decide` applique la table de la story, ligne par ligne, et ne lève jamais.
- R-HELLOVISITS-02 : `rb_visits` n'est lu que s'il vaut exactement `1`, `2`, `3` ou `4` ; toute autre valeur, `04`, ` 4` et `abc` compris, vaut absence. `rb_seen` est présent dès que son nom figure dans l'en-tête, quelle que soit sa valeur. Pour un nom répété, la première occurrence compte.
- R-HELLOVISITS-03 : Une valeur `Set-Cookie` est construite depuis les constantes et le compteur calculé, jamais depuis une valeur reçue, et a exactement la forme de la story : `Path=/; Max-Age=…; Secure; HttpOnly; SameSite=Lax`, sans `Domain`.
- R-HELLOVISITS-04 : `3`, `1800`, `15552000`, le segment `no-hello` et le paramètre `hello=off` sont écrits une fois, dans `hello-visits`.
- R-HELLOVISITS-05 : `hello-visits` n'importe que ses propres fichiers et rejoint `SELF_CONTAINED` de `src/self-contained-packages.spec.ts`.
- R-HELLOVISITS-21 : `serveLanding` n'agit que sur un `GET` de `/`, `/fr` ou `/es` ; toute autre méthode ou tout autre chemin, `/fr/` et `/es/` compris, passe tel quel, sans `Set-Cookie`.
- R-HELLOVISITS-22 : La version avec bandeau est la requête reçue ; la version sans bandeau est la même requête à l'adresse interne, même hôte, mêmes en-têtes.
- R-HELLOVISITS-23 : Les en-têtes conditionnels ne sont transmis que si la réponse ne pose aucun cookie : une réponse qui pose un cookie est un 200.
- R-HELLOVISITS-24 : Une réponse 200 ou 304 de la cible reçoit `Cache-Control: private, no-cache` et ses lignes `Set-Cookie`, et perd `X-Robots-Tag`.
- R-HELLOVISITS-25 : Une réponse d'un autre statut repart sans `Set-Cookie` ; une redirection de l'adresse interne repart avec le chemin de sa `Location` remis à celui de la landing page.
- R-HELLOVISITS-26 : Ni `serveLanding` ni l'edge function n'écrivent une valeur de cookie dans un journal ou une statistique.
- R-HELLOVISITS-27 : Le fichier de l'edge function ne fait que brancher `serveLanding` sur `context.next` ; `netlify.toml` la déclare sur `/`, `/fr`, `/fr/`, `/es`, `/es/`, sans clé `cache`, et nomme son dossier.
- R-HELLOVISITS-28 : `netlify.toml` pose `X-Robots-Tag: noindex` sur les trois adresses internes.
- R-HELLOVISITS-41 : Le prérendu écrit, pour chaque landing page, sa version à l'adresse interne : `/no-hello`, `/fr/no-hello`, `/es/no-hello`.
- R-HELLOVISITS-42 : Le routeur réécrit une adresse interne en sa landing page avec `?hello=off`, et l'inverse en sortie ; aucune route n'a de fichier pour l'adresse interne ni ne lit `hello`.
- R-HELLOVISITS-43 : Le document d'une adresse interne est celui de sa landing page, moins le bloc `rb-sec` du bandeau, plus `data-hello="off"` sur `<html>` : même head, canonical vers la landing page compris, même état déshydraté.
- R-HELLOVISITS-44 : `prerender-pages` lève si une adresse interne est déjà une page de la liste.
- R-HELLOVISITS-45 : `check-route-table` et `check-page-assets` comptent les adresses internes parmi les pages construites et les pages qui lient la feuille des sections.
- R-HELLOVISITS-46 : `check-seo` vérifie qu'une adresse interne ne diffère de sa landing page que par le bandeau et sa marque, qu'aucune page ne la lie et que le sitemap ne la contient pas.
- R-HELLOVISITS-61 : `useLandingVersion` rend, au serveur, `versionOfSearch` de la location du routeur ; au client, `without-band` si `<html>` porte `data-hello="off"`, lu une fois et gardé pour la vie du document.
- R-HELLOVISITS-62 : `RootDocument` écrit la marque par `landingVersionMarker` ; aucune feuille de style ni aucun script ne la lit, et B n'ajoute ni élément ni script à la page.
- R-HELLOVISITS-63 : `HelloBand` rend son bloc `rb-sec` et le bandeau, ou rien ; `LandingPage` le rend sans l'envelopper.
- R-HELLOVISITS-64 : Un retour arrière vers une landing page sans bandeau, dans le même document, la rend sans bandeau, sans erreur d'hydratation.
- R-HELLOVISITS-81 : `SiteLink` rend avec `reloadDocument` un href dont le chemin est une landing page ; tout autre href est inchangé, et un lien de fragment de la landing page vers elle-même reste une navigation de fragment.
- R-HELLOVISITS-101 : `PrivacyCopy` gagne `cookies`, une ligne sur `rb_visits`, `rb_seen` et leur durée, en en, fr et es ; `PrivacyPage` la rend après `logs`. Texte rédigé par l'agent de code, relu par Nicolas avant le commit.
- R-HELLOVISITS-102 : La landing page ne gagne rien d'autre : ni interface de consentement, ni bouton, ni phrase, ni script.

### Acceptance Criteria

- AC-HELLOVISITS-1 : Given un navigateur sans cookie ou dont `rb_visits` est illisible, When il demande la home de n'importe quelle Locale, Then il reçoit la version avec bandeau et `rb_visits=1` et `rb_seen=1`.
- AC-HELLOVISITS-2 : Given `rb_visits` vaut 1 ou 2 et `rb_seen` est absent, When le visiteur revient sur la home, Then il reçoit le bandeau, `rb_visits` augmenté de 1 et `rb_seen=1` ; avec `rb_seen` présent (rechargement, retour dans la demi-heure), il reçoit le bandeau et aucun `Set-Cookie`.
- AC-HELLOVISITS-3 : Given `rb_visits` vaut 3 et `rb_seen` est absent, When le visiteur revient, Then il reçoit la home sans bandeau et `rb_visits=4` sans `rb_seen` ; avec `rb_visits=4`, il reçoit la home sans bandeau et aucun `Set-Cookie`, donc `rb_visits` est écrit quatre fois au plus.
- AC-HELLOVISITS-4 : Given une réponse qui pose un cookie, When on lit ses en-têtes, Then les attributs sont exactement ceux ci-dessus (`SameSite=Lax`, pas `Strict`, et pas de `Domain`), `rb_visits` n'est lu que s'il vaut exactement `1`, `2`, `3` ou `4`, et aucune valeur reçue n'est réécrite dans la réponse.
- AC-HELLOVISITS-5 : Given le CDN Netlify et un navigateur, When la home est demandée deux fois de suite avec `rb_visits=1` puis `rb_visits=2`, Then la seconde réponse porte `rb_visits=3` et non `rb_visits=2` ; la clé de cache dépend de la version servie et non de l'en-tête `Cookie` entier, `Set-Cookie` n'entre jamais dans le cache, et le document est redemandé au serveur à chaque visite (`Cache-Control: private, no-cache`).
- AC-HELLOVISITS-6 : Given les pages du site, When on demande autre chose que la home, Then aucun `Set-Cookie` n'est renvoyé ; seules les requêtes `GET` de la home comptent, dans les trois Locales avec un seul compteur (`/fr` et `/fr/`, `/es` et `/es/` suivent la même règle), y compris celles qu'un lien d'une autre page du site déclenche par une navigation complète ; une redirection (`robusta-build.netlify.app`, `/en`, en 301) ne pose aucun `Set-Cookie`, seule la réponse 200 de la home compte.
- AC-HELLOVISITS-7 : Given les cas limites, When ils sont rejoués, Then un robot ou un navigateur qui refuse les cookies reçoit toujours la version avec bandeau ; six mois après sa dernière écriture `rb_visits` expire et le bandeau revient pour trois visites ; les deux versions ont la même adresse canonique et l'adresse interne de la version sans bandeau n'est liée nulle part et absente du sitemap ; un visiteur arrivé par un lien d'un autre site garde son compteur ; ces cookies ne sont écrits dans aucun journal ni comptés dans aucune statistique ; un navigateur qui précharge la home (prefetch, aperçu) compte comme une visite ; sur un deploy preview ou un branch deploy, le compteur est celui de cet hôte seul et ne passe pas à la production ; un `rb_visits` corrompu après coup (`04`, ` 4`) retombe à la ligne « illisible » : bandeau et `rb_visits=1`.
- AC-HELLOVISITS-8 : Given la version avec bandeau et `rb_visits=3`, When une requête conditionnelle arrive avec son `If-None-Match` et que la règle sert la version sans bandeau, Then elle reçoit un 200 sans bandeau, pas un 304 ; une réponse qui pose un cookie est toujours un 200, une réponse sans cookie posé peut être un 304.
- AC-HELLOVISITS-9 : Given une home sans bandeau et un visiteur sur un article, When il suit un lien du site vers la home, Then le document est chargé depuis le serveur (navigation complète) et la visite est comptée ; When il revient à la home par le bouton Retour du navigateur, Then la home reste sans bandeau, sans clignotement ni erreur d'hydratation.
- AC-HELLOVISITS-10 : Given la page de confidentialité de chaque Locale (`/privacy`, `/fr/privacy`, `/es/privacy`), When on la lit, Then elle a une ligne sur `rb_visits`, `rb_seen` et leur durée ; la home n'a aucune interface de consentement, aucun bouton, aucune phrase, aucun script ajouté.
- AC-HELLOVISITS-11 : Given l'adresse interne de la version sans bandeau demandée directement (visiteur ou robot), When elle répond, Then elle ne pose aucun `Set-Cookie`, ne compte aucune visite et se déclare `noindex` avec un canonical vers la home.

## Boundaries

Un seul zoom : les packages de l'app `robusta-build`, plus l'API HTTP qu'elle
expose.

```
 navigateurs, crawlers
        |  HTTP
        v
 +-----------------------------+
 | Netlify edge function [new] |  (netlify/edge-functions)
 +--------------+--------------+
                | library
                v
 +-----------------------------+      +-------------------------+
 | package hello-visits [new]  |      | landing [modified]      |
 |  règle pure, constantes     |      |  HelloBand selon marque |
 +-----------------------------+      +-------------------------+
        chaque page prérendue (dist/client) : home avec bandeau,
        home sans bandeau [new]
```

### HTTP API of app `robusta-build` — modified

Client code : navigateurs et crawlers, derrière le CDN Netlify.

```
GET /  |  GET /fr  |  GET /es   (aussi avec "/" final)
  Cookie reçu : rb_visits (1 à 4, sinon absent), rb_seen
  200 : la home de la Locale, avec ou sans bandeau, selon la règle
  Set-Cookie : rb_visits et rb_seen selon la règle, jamais mis en cache
  Cache-Control : private, no-cache
  Aucune autre route ne lit ni n'écrit ces cookies.
GET /no-hello  |  /fr/no-hello  |  /es/no-hello   [new, adresse interne]
  200 : la home sans bandeau ; aucun Set-Cookie ; noindex ; canonical = la home
  Pas lié, absent du sitemap.
```

### library API of package `hello-visits` in app `robusta-build` — new

Client code : l'edge function (via `serveLanding`). Aucune autre app ou module ne
le lit.

```ts
type HelloDecision      // version à servir, cookies à poser
enum HelloVersion { WithBand, WithoutBand }

interface HelloVisitsRule {
  /** lit l'en-tête Cookie reçu, applique la table ; ne lève jamais */
  decide(cookieHeader: string | null): HelloDecision;
}
```

Les constantes (`3`, `1800`, `15552000`) vivent dans ce package, à un seul
endroit.

### library API of package `landing` in app `robusta-build` — modified

```ts
interface HelloBand {
  /** rend le bandeau ou rien, selon la marque du document */
  render(locale: string): Element | null;
}
```

### library API of package `components` in app `robusta-build` — modified

```ts
interface SiteLink {
  /** un href qui est une landing page est rendu en navigation complète (reloadDocument) */
  render(href: string): Element;
}
```

Sens des dépendances : edge function → `hello-visits` ; routes → `landing`,
`components` ; rien ne dépend de l'edge function. Les noms exacts des autres
packages touchés (`routes`, `privacy`, `scripts`) : voir la Boundaries du design.

## Décisions

- 2026-12-01 — submitted with fix FIX-HELLOVISITS-1. Why: un HEAD sur la home atteint l'edge function Netlify comme un GET et pose les cookies ; laissé ouvert, à traiter par Nicolas (`micro-intro-visits.fix.md`).

## Documentation updates

- changed la phrase « Netlify runs no code on a request » et ajouté la section « Home band » dans `apps/robusta-build/README.md`
- changed le commentaire d'en-tête de `apps/robusta-build/netlify.toml` (c8ddded)
- changed la page de confidentialité des trois Locales (`pageCopy`, c8ddded)
- change `apps/robusta-build/robusta-build.archi.md` (HTTP API, « n'exécute rien », package `scripts` pour la double prérendu, package `hello-visits`) — why: toujours faux, docman n'écrit pas les `*.archi.md`

## Dependencies

- Dep 1 : pages de confidentialité en trois Locales, livrées par `features/leavelist` (en place, lifted).
