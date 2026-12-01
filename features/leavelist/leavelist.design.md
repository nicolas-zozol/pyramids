---
lastUpdate: '2026-11-30'
feature: leavelist
infix: LEAVELIST
status: IMPLEMENTED
statusDate: '2026-11-30'
commit: '47981c7'
sources: './leavelist.story.md, ./leavelist.brainstorm.md, ./decisions-and-questions.md, ../joinlist/joinlist.design.md, ../joinlist/joinlist.fix.md'
---

# Design : page de départ de la liste d'attente Rooftop et page de confidentialité

Status note: validated by boss atw

## Goal

L'app `api` gagne `POST /waitlists/rooftop/leave`, qui retire l'inscription d'une adresse normalisée et répond la même chose qu'elle soit connue ou non. Sur `robusta-build`, un nouveau package `privacy` publie la page de départ et la page de confidentialité dans les trois Locales, sur un nouveau type de page du schéma d'URL ; le package `waitlist` du site gagne `leave`. Le pourquoi : [la story](./leavelist.story.md). Ce design étend [joinlist.design.md](../joinlist/joinlist.design.md) et ne répète pas ses garanties.

## Boundaries

```
  Arrow = uses the API of, labelled by its kind. HTTP is a runtime call:
  no build dependency between the two apps.

  visitor's browser
      │ HTTP, prerendered pages
      ↓
  app `robusta-build` [modified] ───HTTP───→ app `api` [modified]
  /leave, /privacy in 3 Locales                  │ SQL
                                                 ↓
                                     Postgres (waitlist_entry)
```

Dans `robusta-build`, les dépendances entre packages vont dans un seul sens : routes → `privacy` → `waitlist`, `seo`, `routing`, `components` ; `landing` → `privacy` pour le lien de la popup.

### HTTP API of app `api` — modified

Client code : le package `waitlist` de `robusta-build`.

```
POST /waitlists/rooftop/leave
Origin        comme POST /waitlists/rooftop : absent traité, hors liste 403
Content-Type  application/json
body          { "email": string }        // tout autre champ est ignoré, `website` compris
200           { "status": "left" }       retirée, inconnue, déjà retirée, seulement en quarantaine
422           { "error": "wrong-address" }   absente, non-chaîne, vide ou invalide après normalisation
413 415 400 403 500   comme POST /waitlists/rooftop
```

Garanties :

- Les quatre cas 200 ont le même statut, le même corps et les mêmes en-têtes.
- Le journal de la requête porte le motif `/waitlists/rooftop/leave`, jamais l'adresse ; aucune réponse ne porte `Set-Cookie`.
- CORS inchangé : `POST` est déjà dans `Access-Control-Allow-Methods`.
- `DELETE /waitlists/rooftop/{token}` et la colonne `leave_token` restent tels quels (D2 de [decisions-and-questions.md](./decisions-and-questions.md)) ; aucune migration.
- La garantie de joinlist « aucune route ne prend une adresse pour retirer une inscription » tombe, remplacée par cette route.

### library API of package `waitlist` in app `api` — modified

Path : `apps/api/src/waitlist`. Client code : package `http` de `api`.

Types :

```ts
type LeaveOutcome = "left" | "wrong-address"
```

Interfaces :

```ts
interface Waitlist {
  join(submission: Submission): Promise<JoinOutcome>   // inchangée
  leave(token: string): Promise<void>                  // inchangée
  /** normalise comme join ; retire l'inscription de l'adresse dans cette liste ;
   *  inconnue : "left", rien de retiré ; ne lit ni n'écrit jamais la quarantaine */
  leaveByAddress(email: unknown): Promise<LeaveOutcome>
}
```

Client code, dans `apps/api/src/http/waitlist-routes.ts` :

```ts
import { createWaitlist } from '../waitlist/index.ts';

const rooftop = createWaitlist('rooftop', pool);
const outcome = await rooftop.leaveByAddress(body.email);
if (outcome === 'wrong-address') return reply.code(422).send({ error: 'wrong-address' });
return reply.code(200).send({ status: 'left' });
```

Garanties :

- Une seule normalisation pour `join` et `leaveByAddress` : coupée, en minuscules, règle WHATWG, 254 caractères au plus. `email` prend `unknown`, comme `Submission.email` : la décision sur une valeur qui n'est pas une chaîne reste dans ce package.
- Une adresse invalide ne touche pas la base.
- Une adresse valide coûte une suppression par la clé primaire (`list`, `email`), qu'elle existe ou non.

### library API of package `waitlist` in app `robusta-build` — modified

Path : `apps/robusta-build/src/waitlist`. Client code : la page de départ du package `privacy`.

```ts
type LeaveResult = "left" | "wrong-address" | "failed"

interface WaitlistClient {
  join(email: string, website: string): Promise<WaitlistResult>   // inchangée
  /** envoie l'adresse telle que saisie ; "left" vaut aussi pour une adresse inconnue */
  leave(email: string): Promise<LeaveResult>
}
```

Client code, dans `src/privacy/leave-state.ts` :

```ts
import { type LeaveResult, type WaitlistClient } from '../waitlist/index.ts';

return valid ? client.leave(email) : 'wrong-address';
```

Garanties :

- 200 → `left`, 422 → `wrong-address` ; tout le reste, erreur réseau, délai de 10 s dépassé, 403, 413, 5xx → `failed`.
- Mêmes options de `fetch` que `join`, vers `${API_ORIGIN}/waitlists/rooftop/leave`, corps `{ "email" }` sans champ leurre.
- `LeaveResult` reste distinct de `WaitlistResult` : la popup ne connaît pas `left`.

### library API of package `url-scheme` in app `robusta-build` — modified

Path : `apps/robusta-build/src/routing/url-scheme`. Client code : `src/routing/scheme.ts`, le package `privacy`, `seo/indexing.ts`, `routing/counterparts.ts`, `routing/listed-articles.ts`, `page-data/page-counterparts.ts`, les scripts `prerender-pages.mjs`, `check-route-table.mjs`, `emit-site-files.mjs`.

Types :

```ts
type UrlScheme = {
  products?: string[];    // existant
  /** pages propres au site, hors section de contenu et produits : un segment sous la racine de chaque Locale */
  sitePages?: string[];
  // … contentRoot, defaultLocale, otherLocales, rollSize
}
type PageUrl =
  | … // landing, product, blog-home, category, tag, article : inchangés
  | { kind: "site-page"; locale: string; name: string }
```

Interfaces :

```ts
interface UrlSetDerivations {
  landingPages(scheme: UrlScheme): PageUrl[]   // existante
  productPages(scheme: UrlScheme): PageUrl[]   // existante
  /** chaque page du site dans chaque Locale, Locale par Locale, la Locale par défaut d'abord */
  sitePages(scheme: UrlScheme): PageUrl[]
}
```

Client code, dans `src/privacy/privacy-urls.ts` :

```ts
import { buildUrl } from '../routing/url-scheme/index.ts';

buildUrl(urlScheme, { kind: 'site-page', locale: 'fr', name: 'privacy' }); // '/fr/privacy'
```

Garanties :

- `buildUrl` et `parseUrl` font l'aller-retour : `/leave`, `/fr/leave`, `/es/privacy` ; `/en/privacy` est lu comme `/privacy`, comme pour un produit.
- Le package reste autonome (`self-contained-packages.spec.ts`) : les noms `leave` et `privacy` s'écrivent dans `src/routing/scheme.ts`, `urlScheme.sitePages: ['leave', 'privacy']`, jamais dans `url-scheme`.
- Un nom de page du site n'est ni le content root, ni une Locale, ni un produit, ni un discriminant : une spec de l'instance le vérifie.

Un type de page plutôt que deux produits de plus : un produit est indexable et se compte comme produit dans le sitemap, la page de départ ne l'est jamais (OQ-LEAVELIST-5).

### library API of package `privacy` in app `robusta-build` — new

Path : `apps/robusta-build/src/privacy`. Le package couvre ce que le site dit et laisse faire au visiteur sur les données qu'il garde : la page de confidentialité et la page de départ. Client code : les fichiers de route, et `WaitlistPopup` du package `landing` pour `privacyUrl`.

Types :

```ts
type LeaveState = "idle" | "sending" | LeaveResult
type PrivacyPageProps = { locale: string }
type LeavePageProps = { locale: string }
```

Interfaces :

```ts
/** les exports de src/privacy/index.ts */
interface PrivacyPackage {
  PrivacyPage(props: PrivacyPageProps): ReactElement
  LeavePage(props: LeavePageProps): ReactElement
  /** indexable, versions dans les deux autres Locales */
  privacyHead(locale: string): RouteHead
  /** jamais indexable : titre et description seulement */
  leaveHead(locale: string): RouteHead
  privacyUrl(locale: string): string
  leaveUrl(locale: string): string
}
```

Client code, dans `src/routes/{-$locale}/leave.tsx` :

```ts
import { LeavePage, leaveHead } from '@/privacy/index.ts';

export const Route = createFileRoute('/{-$locale}/leave')({
  head: ({ params }) => leaveHead(params.locale),
  component: () => <LeavePage locale={Route.useParams().locale} />,
});
```

Garanties :

- `privacyUrl` et `leaveUrl` passent par `buildUrl` ; `privacyHref` de `WaitlistPopup` disparaît au profit de `privacyUrl`, mêmes chemins.
- `privacy` n'importe rien de `landing` : pas de cycle.

### Static API of app `robusta-build` — modified

Ce que la build publie, lu par AC-LEAVELIST-4 et AC-LEAVELIST-5 dans le HTML.

- Six pages prérendues : `/leave`, `/fr/leave`, `/es/leave`, `/privacy`, `/fr/privacy`, `/es/privacy`. `prerender-pages.mjs`, `check-route-table.mjs` (pages et fichiers de counterparts), `emit-site-files.mjs` et `page-counterparts.ts` lisent `sitePages(urlScheme)` à côté de `productPages`.
- `isIndexable` : `site-page` `privacy` vrai, `leave` faux, dans toute build. La page de confidentialité a canonique, `hreflang` des trois Locales et `x-default`, og:* et une ligne du sitemap ; la page de départ n'a que titre et description, et garde le `noindex, nofollow` de la route racine.
- `counterpartsOf` et `versionsOf` : la même page dans les deux autres Locales ; `articlesListedBy` : aucune.
- Page de départ, dans `<main>` :

```html
<article class="sk-article" lang="{locale}">
  <h1>{leave.title}</h1>
  <p class="sk-article-lede">{leave.say}</p>
  <form class="sk-field [is-invalid]" novalidate>          <!-- sans action -->
    <label for="leave-email">{leave.label}</label>
    <div class="sk-field-row">
      <span class="sk-input-wrap"><input class="sk-input" id="leave-email" name="email"
        type="email" required autocomplete="email" placeholder="{leave.placeholder}">
        <span class="sk-check sk-field-ok" aria-hidden="true"></span></span>
      <button class="sk-btn sk-btn--primary" type="submit" [disabled]>{leave.button}</button>
    </div>
    <p class="sk-field-error" id="leave-email-error">…{leave.addressError}</p>
    <!-- état failed : <div class="sk-field is-invalid"><p class="sk-field-error" role="status">…{leave.retry}</p></div> -->
  </form>
  <!-- état left : le formulaire laisse place à <p role="status" tabindex="-1">{leave.done}</p>, focalisé -->
</article>
```

- Page de confidentialité, dans `<main>`, un `article.sk-article` : `h1`, chapeau `.sk-article-lede`, puis dans l'ordre ce qui est stocké (une liste de trois lignes, inscription, jeton de sortie, soumissions piégées, chacune avec sa durée, puis la ligne sur les journaux), pourquoi, comment quitter la liste (lien vers `leaveUrl(locale)`, et la phrase « n'importe qui peut retirer une adresse »), le contact (lien `mailto:` de `useContactEmail`).
- Aucune règle CSS nouvelle : classes de `sketch.css` et de `rb-compound.css` seulement ; `rb-compound.css` reste à l'empreinte `65e6cbc444c3`, `rb-tech.css` et `globals.css` ne changent pas.
- `PageCopy` gagne deux clés, dans les trois Locales :

```ts
type PageCopy = {
  privacy: PrivacyCopy;
  leave: LeaveCopy;
  // … clés existantes
}
type PrivacyCopy = {
  head: { title: string; description: string };
  title: string;
  stored: [string, string, string];  // inscription, jeton de sortie, soumissions piégées : quoi, et combien de temps
  logs: string;                      // les journaux de l'API ne contiennent aucune adresse
  // … chapeau, titres des parties, pourquoi, comment partir et libellé du lien, n'importe qui peut retirer, contact
}
type LeaveCopy = {
  head: { title: string; description: string };
  title: string;
  done: string;   // la confirmation, une seule, quelle que soit l'adresse
  retry: string;
  // … chapeau, libellé, placeholder, bouton, erreur d'adresse
}
```

- `scripts/check-seo.mjs` : `EXPECTED_PAGES` vaut `[]`, le mécanisme reste.

## Technical Constraints

- Fastify : `POST /waitlists/rooftop/leave` est un chemin statique ; il cohabite avec `DELETE /waitlists/rooftop/:token`, autre méthode. Enregistrée dans `waitlistRoutes`, la route hérite du hook d'origine, du `bodyLimit` de 4 KiB, du gestionnaire d'erreurs et du journal de `buildServer` sans code neuf.
- Une suppression sans conflit d'unicité ne produit pas d'erreur `pg` portant l'adresse dans `detail` ; l'adresse reste un paramètre de requête, jamais dans le texte SQL.
- Aucun délai ajouté à la réponse : une suppression par clé primaire coûte le même ordre de temps pour une adresse connue ou non, un écart de l'ordre de la variance réseau ; la story n'exige que l'égalité de ce qui est visible (OQ-LEAVELIST-6).
- La route racine résout la Locale par `parseUrl` : sans le type `site-page`, `/fr/privacy` serait rendu en `lang="en"` sans counterparts.
- `check-route-table.mjs` fait échouer la build sur une page construite hors de la dérivation et sur un compte faux de fichiers de données : chaque page du site ajoute un fichier de counterparts.
- `check-seo.mjs` exige un titre et une description propres à chaque page dans sa langue, et un seul `h1`.
- `useContactEmail` : le HTML prérendu porte l'adresse leurre, le navigateur montre la vraie après 5 s.
- Sans JavaScript, ou avant l'hydratation, le bouton de la page de départ est `disabled`, comme celui de la popup : l'adresse n'entre jamais dans l'URL.
- Le test de bout en bout construit le site par `test:e2e` (`ROBUSTA_API_ORIGIN=http://localhost:8787`), sert `dist/client` par `e2e/static-server.mjs`, qui résout déjà `/leave` en `leave.html`.

## Requirements

### API

- R-LEAVELIST-01 : `waitlistRoutes` enregistre `POST /waitlists/<liste>/leave` pour chaque liste : un corps qui n'est pas un objet → 400 ; sinon `leaveByAddress(body.email)`, `left` → 200 `{ "status": "left" }`, `wrong-address` → 422 `{ "error": "wrong-address" }`. Les autres champs du corps ne sont pas lus.
- R-LEAVELIST-02 : `leaveByAddress` partage la normalisation de `join` ; invalide → `wrong-address` sans requête SQL ; valide → supprime la ligne (`list`, adresse) de `waitlist_entry` et répond `left`, ligne présente ou non ; `waitlist_quarantine` n'est jamais touchée.
- R-LEAVELIST-03 : une adresse retirée, inconnue, déjà retirée ou seulement en quarantaine reçoit la même réponse, statut, corps et en-têtes.
- R-LEAVELIST-04 : R-JOINLIST-21 à R-JOINLIST-24 valent pour la nouvelle route : origine, taille, type, corps illisible, aucun `Set-Cookie`, journaux sans adresse.
- R-LEAVELIST-05 : la route par jeton, la colonne `leave_token` et les migrations restent inchangées.

### Site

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

### Livraison

- R-LEAVELIST-41 : `features/leavelist/prompt-design-leavelist-2026-11-30.md` dit à Claude Design, selon le skill `claude-design` section « The code changed first », ce que le code a fait d'abord : les pages de départ et de confidentialité, faites de `.sk-article`, `.sk-field` et `.sk-btn` sans règle neuve, leurs états, et le lien de confidentialité de la popup qui mène désormais à une page construite. Le fichier n'est jamais envoyé.
- R-LEAVELIST-42 : une fois les tests de `apps/api`, ceux du site, le test de bout en bout et la build passés, la ligne `- Fixed:` de FIX-JOINLIST-1 et de FIX-JOINLIST-2 dans `features/joinlist/joinlist.fix.md` est remplie avec la date et la story `leavelist`.

### Tests

- R-LEAVELIST-61 : les tests de `apps/api` couvrent la route et `leaveByAddress` par vitest, `buildServer` et `inject`, sur le Postgres du `docker-compose.yml`, et cherchent l'adresse dans le flux capturé du logger.
- R-LEAVELIST-62 : le test de bout en bout vit dans `apps/robusta-build/e2e`, sur la configuration de joinlist (site sur 4173, API sur 8787, base lue par `pg`). L'adresse est inscrite par un appel direct à `POST /waitlists/rooftop`, puis retirée par le vrai formulaire de la page de départ, dans chaque Locale ; il vérifie la base, les hôtes contactés (`localhost:4173`, `localhost:8787`) et l'absence de cookie.
- R-LEAVELIST-63 : les specs du site couvrent `leave` du client, les états de la page de départ, le markup des deux pages dans les trois Locales (confirmation identique, `.sk-article`, lien de départ, aucun nom de personne dans le HTML prérendu), les têtes, l'aller-retour du schéma d'URL, `isIndexable`, `check-seo` et `check-route-table`.

## Acceptance Criteria

- AC-LEAVELIST-1 : Given une adresse inscrite à la liste Rooftop et la page de départ d'une Locale, When l'inscrit tape son adresse et envoie, Then l'adresse n'est plus dans la liste et la page confirme le départ ; un test de bout en bout (Playwright) qui passe par le vrai formulaire, le site construit et l'API sur le Postgres local le retrouve absente de la base
- AC-LEAVELIST-2 : Given une adresse inconnue, déjà retirée, ou saisie à la casse et aux espaces près, When elle est envoyée à la page de départ, Then le statut, le corps de la réponse et la confirmation affichée sont les mêmes que pour une adresse retirée, rien d'autre n'est retiré, aucune adresse n'apparaît dans les journaux, et rien de visible ne distingue une adresse connue d'une inconnue (même texte, dans chacune des trois Locales) ; une adresse inscrite `Ann@Example.com` et saisie `  ann@example.com ` est retirée
- AC-LEAVELIST-3 : Given une adresse vide ou mal formée, ou une API injoignable, When le visiteur envoie, Then l'adresse invalide est refusée sans rien retirer, et une API injoignable laisse l'adresse saisie avec une ligne de nouvel essai, comme la popup
- AC-LEAVELIST-4 : Given les trois Locales, When on lit la build, Then la page de départ existe en `en` (sans préfixe), `fr` et `es`, est `noindex` dans toute build, ne pose aucun cookie, ne charge aucun script externe (BR-ROBUSTA-2), et la page de confidentialité y renvoie ; la page de confidentialité est indexable en build de production
- AC-LEAVELIST-5 : Given `/privacy`, `/fr/privacy` et `/es/privacy`, When on les lit, Then chacune dit ce qui est stocké en trois lignes, une par catégorie avec sa durée (l'inscription, gardée jusqu'à ce que l'inscrit quitte la liste ou que le message d'ouverture de Rooftop soit envoyé ; le jeton de sortie ; les soumissions piégées par le champ leurre, gardées pour toujours avec leur date, leur adresse et le contenu du leurre), plus une ligne disant que les journaux de l'API ne contiennent aucune adresse, pourquoi on stocke, comment quitter la liste, que n'importe qui peut retirer une adresse, et le contact pour toute autre demande (voir la quarantaine, en demander la suppression) ; le site s'y nomme Robusta Build, jamais une personne ; le contact vient du mécanisme `use-contact-email` ; la page est dans la colonne `.sk-article` du design system, sans CSS neuve dans `rb-compound.css`
- AC-LEAVELIST-6 : Given la build et les tests, When on les lance, Then les tests de `apps/api`, ceux du site, le test de bout en bout et la build passent, `EXPECTED_PAGES` de `scripts/check-seo.mjs` est vidée avec son test (`check-seo.spec.ts`), un lien vers une page non construite fait toujours échouer la build, et `features/leavelist/prompt-design-leavelist-2026-11-30.md` existe, écrit selon le skill `claude-design` (section « The code changed first »), jamais envoyé
- AC-LEAVELIST-7 : Given les cas limites, When on les rejoue, Then un tiers qui tape l'adresse d'un autre la retire (risque accepté), et cet inscrit ne reçoit pas le message d'ouverture de Rooftop ; une adresse retirée puis réinscrite est de nouveau dans la liste ; une adresse qui n'est que dans la quarantaine reçoit la même confirmation et sa ligne de quarantaine reste ; sortir de la liste ne purge pas la quarantaine, que la page de confidentialité annonce sans limite ; une adresse d'une liste supprimée après l'envoi du message d'ouverture reçoit la même confirmation qu'une adresse inconnue ; un champ leurre rempli n'a pas de sens ici et n'est pas lu

Edge cases to test :

- Une adresse inscrite et aussi en quarantaine : le départ retire l'inscription, la ligne de quarantaine reste.
- Un départ par adresse, puis l'ancien jeton présenté à `DELETE /waitlists/rooftop/{token}` : 200 `left`, rien de retiré.
- Une adresse retirée par un tiers puis réinscrite par son titulaire : dans la liste, avec un jeton neuf.
- Un corps de départ portant `website` rempli : l'adresse est retirée, rien n'entre en quarantaine.
- La base injoignable pendant un départ : 500, la page garde l'adresse et affiche la ligne de nouvel essai ; un nouvel envoi qui réussit confirme et retire la ligne.

## Dependencies

- Depends on : Dep 1 à 3 de [la story](./leavelist.story.md#dependencies). L'API de recette porte la route avant qu'un branch deploy du site l'appelle ; `CORS_ORIGINS` ne change pas.
- Blocks : la mise en ligne de la popup (Dep 2) ; la clôture de FIX-JOINLIST-1 et FIX-JOINLIST-2.
