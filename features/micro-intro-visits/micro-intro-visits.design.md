---
lastUpdate: '2026-12-01'
feature: micro-intro-visits
infix: HELLOVISITS
status: IMPLEMENTED
statusDate: '2026-12-01'
commit: 'd5e35d6'
sources: '[story](micro-intro-visits.story.md), [brainstorm](micro-intro-visits.brainstorm.md), [handoff](../copywriting/prompt-code-micro-intro-2026-11-29.md), [décisions](decisions-and-questions.md)'
---

# Design : la landing page perd son bandeau « new here? » à la quatrième visite

Status note: validated by boss atw

## Goal

Une edge function Netlify lit `rb_visits` et `rb_seen` sur chaque `GET` d'une landing page, applique la règle pure du package `hello-visits` et sert l'une des deux versions prérendues de la landing page de la Locale, en posant les cookies après le cache. La version sans bandeau est une réécriture de la landing page dans le routeur, jamais une route à elle : les deux documents ont les mêmes matches et le même état déshydraté, et ne diffèrent que par le bloc du bandeau et la marque `data-hello="off"` de `<html>`. Le pourquoi : [la story](micro-intro-visits.story.md).

## Boundaries

Un seul zoom : les packages de l'app `robusta-build` et son edge function.

```
 browsers, crawlers
        |
        | HTTP
        v
 +-------------------------+          +--------------------------+
 | edge function [new]     |          | package scripts          |
 | netlify/edge-functions  |          | [modified]               |
 +------------+------------+          +-------------+------------+
              | library                             | library
              v                                     v
 +---------------------------------------------------------------+
 |                  package hello-visits [new]                   |
 +---------------------------------------------------------------+
              ^ library                             ^ library
              |                                     |
 +------------+------------+  library  +------------+------------+
 | package routes          |---------->| package landing         |
 | [modified]              |           | [modified]              |
 +------------+------------+           +------------+------------+
              | library                             | library
              v                                     v
 +-------------------------+           +-------------------------+
 | package privacy         |           | package components      |
 | [modified]              |           | [modified]              |
 +-------------------------+           +-------------------------+
```

Sens des dépendances : tout va vers `hello-visits`, qui n'importe que ses propres fichiers ; rien ne dépend de l'edge function. Le package `routes` est `src/router.tsx` et `src/routes`.

### HTTP API of app `robusta-build` — modified

Client code : navigateurs et crawlers, derrière le CDN Netlify.

```
GET /  |  /fr  |  /es                    (canonical URL de chaque landing page)
  Cookie lu : rb_visits, rb_seen ; aucun autre
  200 : la landing page de la Locale, avec ou sans bandeau, selon la table de la story
  Set-Cookie : 0, 1 ou 2 lignes, ajoutées après le cache, jamais mises en cache
  Cache-Control : private, no-cache
  la réponse pose un cookie : If-None-Match non transmis, toujours 200
  elle n'en pose aucun : If-None-Match transmis, 304 possible
  X-Robots-Tag : jamais
GET /fr/  |  /es/
  301 de l'hébergeur vers /fr, /es ; aucun Set-Cookie
Autre méthode que GET sur ces chemins : inchangée, aucun Set-Cookie
Redirection (robusta-build.netlify.app, /en) : inchangée, aucun Set-Cookie
GET /no-hello  |  /fr/no-hello  |  /es/no-hello    [new, adresse interne]
  200 : la version sans bandeau ; aucun Set-Cookie ; X-Robots-Tag: noindex
  head : celui de la landing page (canonical, hreflang, robots)
Toute autre route : inchangée, aucun Set-Cookie
```

Déclaration dans `apps/robusta-build/netlify.toml`, clés seulement :

- `[build] edge_functions = "apps/robusta-build/netlify/edge-functions"`, relatif à la racine comme `publish`.
- `[[edge_functions]]`, `function = "hello-visits"`, une entrée par chemin : `/`, `/fr`, `/fr/`, `/es`, `/es/`. Aucune clé `cache` : la réponse de la fonction n'entre pas dans le cache, les fichiers qu'elle demande y entrent, un par chemin, donc un par version.
- `[[headers]]` sur les trois adresses internes : `X-Robots-Tag = "noindex"`.
- Le dossier ne contient que `hello-visits.ts` : Netlify fait une edge function de chaque fichier qu'il y trouve.

### library API of package `hello-visits` in app `robusta-build` — new

Client code : l'edge function (`serveLanding`), le package `routes` (la paire de réécriture), le package `landing` (`HelloVersion`, `versionOfSearch`), le package `scripts` (`internalAddressOf`). Aucune autre app ou module.

Types :

```ts
type HelloVersion = 'with-band' | 'without-band';

type HelloDecision = {
  version: HelloVersion;
  /** the Set-Cookie values to append, in order; empty: none */
  setCookies: string[];
};
```

Interfaces :

```ts
interface HelloVisitsRule {
  /** the story's table on the received Cookie header; never throws, never echoes a received value */
  decide(cookieHeader: string | null): HelloDecision;
}

interface PassThrough {
  /** Netlify's context.next: the request down the chain, conditional headers forwarded or not */
  (request: Request, options: { sendConditionalRequest: boolean }): Promise<Response>;
}

interface LandingServer {
  /** serves the version decide() chooses; anything but a GET of /, /fr or /es passes through untouched */
  serveLanding(request: Request, next: PassThrough): Promise<Response>;
}

interface InternalAddresses {
  /** '/' → '/no-hello', '/fr' → '/fr/no-hello' */
  internalAddressOf(landingPath: string): string;
  /** router rewrite in: an internal address, final '/' or not, → its landing path with ?hello=off */
  rewriteIn(url: URL): URL | undefined;
  /** router rewrite out: a landing path with ?hello=off → its internal address */
  rewriteOut(url: URL): URL | undefined;
  /** 'without-band' when the router search carries hello=off */
  versionOfSearch(search: Record<string, unknown>): HelloVersion;
}
```

Client code, l'edge function `netlify/edge-functions/hello-visits.ts` :

```ts
import { serveLanding } from '../../src/hello-visits/index.ts';

interface NetlifyContext {
  next(request: Request, options: { sendConditionalRequest: boolean }): Promise<Response>;
}

export default (request: Request, context: NetlifyContext) =>
  serveLanding(request, (forwarded, options) => context.next(forwarded, options));
```

Contrat de `serveLanding` :

- Méthode autre que `GET`, ou chemin autre que `/`, `/fr`, `/es` : `next(request, { sendConditionalRequest: true })`, rendu tel quel.
- Cible : la requête reçue pour `with-band` ; pour `without-band`, la même requête à l'adresse interne de son chemin, même hôte, mêmes en-têtes. `context.next` accepte une requête du même hôte à une autre URL : c'est la réécriture de Netlify qui rend une réponse modifiable.
- `sendConditionalRequest` vaut `true` si et seulement si `setCookies` est vide. Sinon Netlify retire `If-None-Match` et les autres en-têtes conditionnels, et l'origine répond 200.
- Réponse 200 ou 304 de la cible : une nouvelle réponse, même statut, même corps, mêmes en-têtes, plus `Cache-Control: private, no-cache` et une ligne `Set-Cookie` par valeur de `setCookies`, moins `X-Robots-Tag`.
- Autre statut : rendu sans `Set-Cookie`. Une redirection de l'adresse interne (la règle forcée de `robusta-build.netlify.app` redirige tout chemin) revient avec le chemin de sa `Location` remis au chemin de la landing page.
- Aucune sortie console, aucun en-tête recopié ailleurs.

### library API of package `routes` in app `robusta-build` — modified

Client code : TanStack Start, qui appelle `getRouter` au rendu serveur, au prérendu et dans le navigateur.

```ts
interface RouterFactory {
  /** the router over the route tree; its rewrite pair maps each internal address to its landing page and back */
  getRouter(): Router;
}
```

Client code, `src/router.tsx` et `RootDocument` dans `src/routes/__root.tsx` :

```tsx
import { rewriteIn, rewriteOut } from './hello-visits/index.ts';
createRouter({ routeTree, /* … */
  rewrite: { input: ({ url }) => rewriteIn(url), output: ({ url }) => rewriteOut(url) },
});

import { landingVersionMarker, useLandingVersion } from '@/landing/index.ts';
const version = useLandingVersion();
<html lang={locale} {...landingVersionMarker(version)}>{/* … */}</html>
```

Aucun fichier de route pour l'adresse interne, et aucune route ne lit `hello` dans `validateSearch` ou `loaderDeps`.

### library API of package `landing` in app `robusta-build` — modified

Client code : `RootDocument` du package `routes`.

```ts
type HelloVersion; // of hello-visits

interface LandingVersion {
  /** server: versionOfSearch of the router location; client: 'without-band' when <html> carries data-hello="off", read once, held for the life of the document */
  useLandingVersion(): HelloVersion;
  /** the <html> attributes: { 'data-hello': 'off' } for without-band, {} for with-band */
  landingVersionMarker(version: HelloVersion): Record<string, string>;
}
```

Code interne : `HelloBand` (`src/landing/HelloBand.tsx`) rend son bloc `rb-sec` et le bandeau, ou rien quand `useLandingVersion()` vaut `without-band` ; `LandingPage` le rend sans l'envelopper.

La marque est l'attribut `data-hello="off"` de `<html>`, posé sur la seule version sans bandeau, jamais une donnée de l'état déshydraté du routeur : elle se lit dans le fichier HTML, que `check-seo` compare et que `curl` montre, sans les options `dehydrate` et `hydrate` du routeur.

### library API of package `components` in app `robusta-build` — modified

Client code : `Header`, `HomeTop`, `PrivacyPage` et le design system, qui reçoit `SiteLink` comme composant de lien.

```ts
interface SiteLinkComponent {
  /** a href whose path is a landing page renders with reloadDocument: the browser loads the document; any other href unchanged */
  SiteLink(props: SkLinkProps): JSX.Element;
}
```

Client code, dans `Header` :

```tsx
import { SiteLink } from '../components/index.ts';
<SiteLink href={landing} className="rb-logo" aria-label={header.homeLabel}>{/* … */}</SiteLink>
```

Une landing page est reconnue par `parseUrl(urlScheme, path)?.kind === 'landing'`, le fragment retiré. Un lien de fragment de la landing page vers elle-même (`/#rooftop` sur `/`) reste une navigation de fragment du navigateur, sans rechargement.

### library API of package `privacy` in app `robusta-build` — modified

Client code : la route `/{-$locale}/privacy`. `PrivacyCopy` vit dans la Site configuration, `src/seopyramids.config.ts`.

```ts
type PrivacyCopy = {
  // …
  logs: string;
  /** one line: rb_visits and rb_seen, what they choose, their duration (6 months, 30 minutes) */
  cookies: string;
};
```

`PrivacyPage` rend `cookies` en un paragraphe juste après `logs`, sans titre nouveau, dans les trois Locales : la page dit déjà ce qui est stocké et pour combien de temps (décidé le 2026-12-01, D5 de [decisions-and-questions.md](decisions-and-questions.md)).

### CLI API of package `scripts` in app `robusta-build` — modified

Client code : `yarn build`. Chaque audit écrit une ligne par défaut et sort en 1 s'il en trouve un.

- `prerender-pages.mjs` : la liste gagne l'adresse interne de chaque landing page, après les landing pages. Il lève `internal address <path> collides with a page of the site` si une adresse interne est déjà une page de la liste.
- `check-route-table.mjs` : la table construite égale les pages dérivées plus les adresses internes ; les fichiers de données dus ne changent pas.
- `check-seo.mjs` : une adresse interne sort de l'audit par page (titre partagé, canonical, hreflang) et passe trois contrôles : `<internal>: differs from <landing> beyond the hello band and its marker`, `<page>: link to internal address <internal>`, `<loc>: internal address in the sitemap`.
- `check-page-assets.mjs` : les adresses internes rejoignent les pages qui lient la feuille des sections.
- `emit-site-files.mjs` : inchangé ; le sitemap dérive des page URLs du schéma, qui n'ont pas d'adresse interne.

## Technical Constraints

- TanStack Router (router-core 1.171) hydrate en comparant les match ids déshydratés à ceux de l'URL du navigateur, qui reste `/` après une réécriture Netlify. Une route `/no-hello` aurait d'autres ids : la version sans bandeau est donc la landing page réécrite dans le routeur, avec les mêmes ids (`route.id` + chemin interpolé, sans `loaderDeps`).
- Le rendu serveur redirige quand le `publicHref` de la requête diffère de celui reconstruit depuis le chemin interne. La réécriture est donc une paire : l'entrée porte `?hello=off`, la sortie le retraduit en adresse interne. L'état déshydraté ne contient que matches, loader data et manifest : il est le même dans les deux documents.
- Le prérendu demande chaque chemin avec une barre finale et suit les redirections ; avec `autoSubfolderIndex: false`, il écrit `no-hello.html`, `fr/no-hello.html`, `es/no-hello.html`. `rewriteIn` accepte donc l'adresse interne avec ou sans `/` final.
- Netlify Edge Functions : runtime Deno ; les en-têtes conditionnels sont retirés par défaut et transmis avec `sendConditionalRequest: true` ; l'origine est appelée avec `redirect: "manual"`, une redirection revient donc comme réponse 3xx ; les en-têtes d'une réponse de `fetch` sont figés, d'où une nouvelle `Response`.
- `hello-visits` est lu par Deno (edge function) et par Node 22.18 par effacement des types (scripts de build) : syntaxe TypeScript effaçable seulement, sans `enum`, `namespace` ni propriété de paramètre, d'où une union de chaînes pour `HelloVersion` ; imports relatifs avec `.ts` ; ni `node:`, ni dépendance npm, ni alias `@/` ; API web standard (`Request`, `Response`, `Headers`, `URL`).
- `tsconfig.json` inclut `**/*.ts` : `check:types` vérifie l'edge function, qui ne peut pas importer `https://edge.netlify.com` : son contexte est typé par l'interface locale `NetlifyContext`, une méthode `next`, et `@netlify/edge-functions` n'entre pas dans le manifeste de l'app. Vitest ne lit que `src` et `scripts` : les specs de la règle et de `serveLanding` vivent dans `src/hello-visits`.
- `vite dev` ne lance pas l'edge function ; l'adresse interne s'y voit grâce à la réécriture du routeur. La décision ne se voit qu'avec `npx netlify-cli dev` ou un draft deploy, jamais `--prod`.

## Requirements

### Rule

- R-HELLOVISITS-01: `decide` applique la table de la story, ligne par ligne, et ne lève jamais.
- R-HELLOVISITS-02: `rb_visits` n'est lu que s'il vaut exactement `1`, `2`, `3` ou `4` ; toute autre valeur, `04`, ` 4` et `abc` compris, vaut absence. `rb_seen` est présent dès que son nom figure dans l'en-tête, quelle que soit sa valeur. Pour un nom répété, la première occurrence compte.
- R-HELLOVISITS-03: Une valeur `Set-Cookie` est construite depuis les constantes et le compteur calculé, jamais depuis une valeur reçue, et a exactement la forme de la story : `Path=/; Max-Age=…; Secure; HttpOnly; SameSite=Lax`, sans `Domain`.
- R-HELLOVISITS-04: `3`, `1800`, `15552000`, le segment `no-hello` et le paramètre `hello=off` sont écrits une fois, dans `hello-visits`.
- R-HELLOVISITS-05: `hello-visits` n'importe que ses propres fichiers et rejoint `SELF_CONTAINED` de `src/self-contained-packages.spec.ts`.

### Serving

- R-HELLOVISITS-21: `serveLanding` n'agit que sur un `GET` de `/`, `/fr` ou `/es` ; toute autre méthode ou tout autre chemin, `/fr/` et `/es/` compris, passe tel quel, sans `Set-Cookie`.
- R-HELLOVISITS-22: La version avec bandeau est la requête reçue ; la version sans bandeau est la même requête à l'adresse interne, même hôte, mêmes en-têtes.
- R-HELLOVISITS-23: Les en-têtes conditionnels ne sont transmis que si la réponse ne pose aucun cookie : une réponse qui pose un cookie est un 200.
- R-HELLOVISITS-24: Une réponse 200 ou 304 de la cible reçoit `Cache-Control: private, no-cache` et ses lignes `Set-Cookie`, et perd `X-Robots-Tag`.
- R-HELLOVISITS-25: Une réponse d'un autre statut repart sans `Set-Cookie` ; une redirection de l'adresse interne repart avec le chemin de sa `Location` remis à celui de la landing page.
- R-HELLOVISITS-26: Ni `serveLanding` ni l'edge function n'écrivent une valeur de cookie dans un journal ou une statistique.
- R-HELLOVISITS-27: Le fichier de l'edge function ne fait que brancher `serveLanding` sur `context.next` ; `netlify.toml` la déclare sur `/`, `/fr`, `/fr/`, `/es`, `/es/`, sans clé `cache`, et nomme son dossier.
- R-HELLOVISITS-28: `netlify.toml` pose `X-Robots-Tag: noindex` sur les trois adresses internes.

### Two versions

- R-HELLOVISITS-41: Le prérendu écrit, pour chaque landing page, sa version à l'adresse interne : `/no-hello`, `/fr/no-hello`, `/es/no-hello`.
- R-HELLOVISITS-42: Le routeur réécrit une adresse interne en sa landing page avec `?hello=off`, et l'inverse en sortie ; aucune route n'a de fichier pour l'adresse interne ni ne lit `hello`.
- R-HELLOVISITS-43: Le document d'une adresse interne est celui de sa landing page, moins le bloc `rb-sec` du bandeau, plus `data-hello="off"` sur `<html>` : même head, canonical vers la landing page compris, même état déshydraté.
- R-HELLOVISITS-44: `prerender-pages` lève si une adresse interne est déjà une page de la liste.
- R-HELLOVISITS-45: `check-route-table` et `check-page-assets` comptent les adresses internes parmi les pages construites et les pages qui lient la feuille des sections.
- R-HELLOVISITS-46: `check-seo` vérifie qu'une adresse interne ne diffère de sa landing page que par le bandeau et sa marque, qu'aucune page ne la lie et que le sitemap ne la contient pas.

### Marker

- R-HELLOVISITS-61: `useLandingVersion` rend, au serveur, `versionOfSearch` de la location du routeur ; au client, `without-band` si `<html>` porte `data-hello="off"`, lu une fois et gardé pour la vie du document.
- R-HELLOVISITS-62: `RootDocument` écrit la marque par `landingVersionMarker` ; aucune feuille de style ni aucun script ne la lit, et B n'ajoute ni élément ni script à la page.
- R-HELLOVISITS-63: `HelloBand` rend son bloc `rb-sec` et le bandeau, ou rien ; `LandingPage` le rend sans l'envelopper.
- R-HELLOVISITS-64: Un retour arrière vers une landing page sans bandeau, dans le même document, la rend sans bandeau, sans erreur d'hydratation.

### Links

- R-HELLOVISITS-81: `SiteLink` rend avec `reloadDocument` un href dont le chemin est une landing page ; tout autre href est inchangé, et un lien de fragment de la landing page vers elle-même reste une navigation de fragment.

### Privacy

- R-HELLOVISITS-101: `PrivacyCopy` gagne `cookies`, une ligne sur `rb_visits`, `rb_seen` et leur durée, en en, fr et es ; `PrivacyPage` la rend après `logs`. Texte rédigé par l'agent de code, relu par Nicolas avant le commit.
- R-HELLOVISITS-102: La landing page ne gagne rien d'autre : ni interface de consentement, ni bouton, ni phrase, ni script.

## Acceptance Criteria

Ceux de la story, recopiés tels quels.

- AC-HELLOVISITS-1 : Given un navigateur sans cookie ou dont `rb_visits` est
  illisible, When il demande la home de n'importe quelle Locale, Then il reçoit
  la version avec bandeau et `rb_visits=1` et `rb_seen=1`.
- AC-HELLOVISITS-2 : Given `rb_visits` vaut 1 ou 2 et `rb_seen` est absent, When
  le visiteur revient sur la home, Then il reçoit le bandeau, `rb_visits`
  augmenté de 1 et `rb_seen=1` ; avec `rb_seen` présent (rechargement, retour
  dans la demi-heure), il reçoit le bandeau et aucun `Set-Cookie`.
- AC-HELLOVISITS-3 : Given `rb_visits` vaut 3 et `rb_seen` est absent, When le
  visiteur revient, Then il reçoit la home sans bandeau et `rb_visits=4` sans
  `rb_seen` ; avec `rb_visits=4`, il reçoit la home sans bandeau et aucun
  `Set-Cookie`, donc `rb_visits` est écrit quatre fois au plus.
- AC-HELLOVISITS-4 : Given une réponse qui pose un cookie, When on lit ses
  en-têtes, Then les attributs sont exactement ceux ci-dessus (`SameSite=Lax`,
  pas `Strict`, et pas de `Domain`), `rb_visits` n'est lu que s'il vaut
  exactement `1`, `2`, `3` ou `4`, et aucune valeur reçue n'est réécrite dans la
  réponse.
- AC-HELLOVISITS-5 : Given le CDN Netlify et un navigateur, When la home est
  demandée deux fois de suite avec `rb_visits=1` puis `rb_visits=2`, Then la
  seconde réponse porte `rb_visits=3` et non `rb_visits=2` ; la clé de cache
  dépend de la version servie et non de l'en-tête `Cookie` entier, `Set-Cookie`
  n'entre jamais dans le cache, et le document est redemandé au serveur à chaque
  visite (`Cache-Control: private, no-cache`).
- AC-HELLOVISITS-6 : Given les pages du site, When on demande autre chose que la
  home, Then aucun `Set-Cookie` n'est renvoyé ; seules les requêtes `GET` de la
  home comptent, dans les trois Locales avec un seul compteur (`/fr` et `/fr/`,
  `/es` et `/es/` suivent la même règle), y compris celles qu'un lien d'une
  autre page du site déclenche par une navigation complète ; une redirection
  (`robusta-build.netlify.app`, `/en`, en 301) ne pose aucun `Set-Cookie`, seule
  la réponse 200 de la home compte.
- AC-HELLOVISITS-7 : Given les cas limites, When ils sont rejoués, Then un robot
  ou un navigateur qui refuse les cookies reçoit toujours la version avec
  bandeau ; six mois après sa dernière écriture `rb_visits` expire et le bandeau
  revient pour trois visites ; les deux versions ont la même adresse canonique
  et l'adresse interne de la version sans bandeau n'est liée nulle part et
  absente du sitemap ; un visiteur arrivé par un lien d'un autre site garde son
  compteur ; ces cookies ne sont écrits dans aucun journal ni comptés dans
  aucune statistique ; un navigateur qui précharge la home (prefetch, aperçu)
  compte comme une visite ; sur un deploy preview ou un branch deploy, le
  compteur est celui de cet hôte seul et ne passe pas à la production ; un
  `rb_visits` corrompu après coup (`04`, ` 4`) retombe à la ligne « illisible » :
  bandeau et `rb_visits=1`.
- AC-HELLOVISITS-8 : Given la version avec bandeau et `rb_visits=3`, When une
  requête conditionnelle arrive avec son `If-None-Match` et que la règle sert la
  version sans bandeau, Then elle reçoit un 200 sans bandeau, pas un 304 ; une
  réponse qui pose un cookie est toujours un 200, une réponse sans cookie posé
  peut être un 304.
- AC-HELLOVISITS-9 : Given une home sans bandeau et un visiteur sur un article,
  When il suit un lien du site vers la home, Then le document est chargé depuis
  le serveur (navigation complète) et la visite est comptée ; When il revient à
  la home par le bouton Retour du navigateur, Then la home reste sans bandeau,
  sans clignotement ni erreur d'hydratation.
- AC-HELLOVISITS-10 : Given la page de confidentialité de chaque Locale
  (`/privacy`, `/fr/privacy`, `/es/privacy`), When on la lit, Then elle a une
  ligne sur `rb_visits`, `rb_seen` et leur durée ; la home n'a aucune interface de
  consentement, aucun bouton, aucune phrase, aucun script ajouté.
- AC-HELLOVISITS-11 : Given l'adresse interne de la version sans bandeau
  demandée directement (visiteur ou robot), When elle répond, Then elle ne pose
  aucun `Set-Cookie`, ne compte aucune visite et se déclare `noindex` avec un
  canonical vers la home.

Cas limites à tester :

- `rb_visits=3` et `rb_seen` présent (rechargement pendant la troisième visite) : bandeau, aucun `Set-Cookie`.
- `rb_seen` présent sans `rb_visits` : bandeau, `rb_visits=1` et `rb_seen=1`.
- `rb_visits` à `0`, `5`, `04`, ` 4` ou `abc` : la ligne « illisible ».
- `rb_visits=4` avec `rb_seen` présent : sans bandeau, aucun `Set-Cookie`.
- Un `HEAD` ou un `POST` sur la landing page : aucun `Set-Cookie`.
- `/fr/` et `/es/` : le 301 de l'hébergeur, sans `Set-Cookie`.
- Une redirection de l'adresse interne sur `robusta-build.netlify.app` : redirection vers la landing page, pas vers l'adresse interne, sans `Set-Cookie`.
- Retour arrière depuis un article vers une landing page sans bandeau, dans le même document : sans bandeau, sans erreur d'hydratation.
- Adresse interne demandée directement : `X-Robots-Tag: noindex`, canonical de la landing page, aucun `Set-Cookie`, et le document s'hydrate sur la landing page.
- Sur la landing page, les liens d'en-tête vers `#rooftop` et `#masala` défilent sans recharger le document.

## Dependencies

- Depends on : les pages de confidentialité des trois Locales, livrées par `features/leavelist` (en place).
