---
lastUpdate: '2026-11-29'
feature: joinlist
infix: JOINLIST
status: IMPLEMENTED
statusDate: '2026-11-29'
commit: 'c1f888f'
sources: './joinlist.story.md, ./joinlist.brainstorm.md, ./joinlist.fix.md, ./decisions-and-questions.md, ../copywriting/prompt-code-site-2026-11-22-soir.md'
---

# Design : liste d'attente de Rooftop, popup, API et champ leurre

Status note: validated by boss atw

## Goal

Une nouvelle app `apps/api` (Fastify, Postgres) reçoit l'inscription à la liste d'attente de Rooftop et sa sortie par jeton ; elle décide seule du champ leurre et garde les rejets en quarantaine. Sur `apps/robusta-build`, la popup des planches `Waitlist` et `WaitlistDone` remplace le `mailto:` de la carte Rooftop et envoie l'adresse par `fetch` au package `waitlist` du site. Le pourquoi : [la story](./joinlist.story.md).

## Boundaries

```
  Arrow = uses the API of, labelled by its kind. HTTP is a runtime call:
  no build dependency between the two apps.

  visitor's browser
      │ HTTP, prerendered pages
      ↓
  app `robusta-build` [modified] ───HTTP───→ app `api` [new]
                                                 │ SQL
                                                 ↓
                                     Postgres 16 of the machine
                                     (outside; docker-compose.yml
                                      locally)
```

### HTTP API of app `api` — new

Client code : le package `waitlist` de `robusta-build` ; plus tard, la page de sortie (FIX-JOINLIST-2) et `/analytics` (web-analytics-epic).

```
POST /waitlists/rooftop
Origin       absent (appel direct) : traité ; présent : dans la liste CORS, sinon 403
Content-Type application/json
body         { "email": string, "website": string }      // website : le champ leurre
200          { "status": "joined" }     inscrite, déjà inscrite, ou leurre rempli ou absent
422          { "error": "wrong-address" }   leurre vide, adresse invalide après normalisation
413          { "error": "too-large" }       corps de plus de 4 KiB
415          { "error": "media-type" }      autre Content-Type que JSON
400          { "error": "bad-request" }     JSON illisible, corps qui n'est pas un objet
403          { "error": "origin" }          Origin hors liste, avant toute lecture du corps
500          { "error": "unavailable" }     base injoignable

DELETE /waitlists/rooftop/{token}
200          { "status": "left" }       jeton connu, inconnu ou déjà utilisé
403, 500     comme ci-dessus

OPTIONS (preflight)  204 pour une origine de la liste, 403 sinon
```

Garanties :

- Une réponse 200 de `POST` est la même, statut, corps et en-têtes, que la soumission soit inscrite ou mise en quarantaine.
- CORS : `Access-Control-Allow-Origin` vaut l'origine exacte reçue, jamais `*` ; `Vary: Origin` ; méthodes `POST, DELETE` ; en-tête `Content-Type` ; aucun `Access-Control-Allow-Credentials` ; `Access-Control-Max-Age: 600`.
- Aucune réponse ne porte `Set-Cookie`.
- Aucune route ne prend une adresse pour retirer une inscription.

### library API of package `waitlist` in app `api` — new

Path : `apps/api/src/waitlist`. Client code : package `http` de `api`. La décision métier vit ici ; `http` ne fait que traduire les issues en statuts.

Types :

```ts
type WaitlistName = "rooftop"
type Submission = {
  email: unknown;    // la valeur reçue, absente comprise
  website: unknown;  // le champ leurre, tel que reçu
}
type JoinOutcome = "joined" | "quarantined" | "wrong-address"
```

Interfaces :

```ts
interface Waitlist {
  /** leurre d'abord : absent, non-chaîne ou non vide après trim → quarantaine ;
   *  puis l'adresse, coupée et en minuscules ; jamais de mise à jour d'une inscription existante */
  join(submission: Submission): Promise<JoinOutcome>
  /** retire l'inscription du jeton ; jeton inconnu : rien */
  leave(token: string): Promise<void>
}
```

Client code, dans `apps/api/src/http` :

```ts
import { createWaitlist } from '../waitlist/index.ts';

const rooftop = createWaitlist('rooftop', pool);
const outcome = await rooftop.join({ email: body.email, website: body.website });
if (outcome === 'wrong-address') return reply.code(422).send({ error: 'wrong-address' });
return reply.code(200).send({ status: 'joined' }); // joined et quarantined : une seule réponse
```

Garanties :

- Adresse valide : la règle « valid email address » du WHATWG, celle de `input type="email"`, et 254 caractères au plus, appliquée à l'adresse normalisée.
- `joined` sur une adresse déjà inscrite garde la ligne et son jeton ; deux `join` concurrents de la même adresse laissent une ligne.
- `quarantined` n'écrit qu'en quarantaine, même quand l'adresse est celle d'un abonné.
- Le jeton : 32 octets de `crypto.randomBytes`, en base64url, unique ; il ne sort de ce package que par la base.

Stockage, dans la base de Robusta Build :

- `waitlist_entry` : `list`, `email` normalisée, `leave_token` unique, `joined_at` ; clé primaire (`list`, `email`). La sortie supprime la ligne : une réinscription crée une ligne et un jeton neufs, l'ancien jeton reste inconnu.
- `waitlist_quarantine` : un identifiant, `list`, `received_at`, `email` et `website` tels que reçus, en texte, `null` quand absents. Aucune contrainte d'unicité, aucune purge.
- `schema_migration` : les migrations appliquées. Au démarrage, l'app applique une fois chacune ses migrations SQL numérotées de `apps/api/migrations`, sous un verrou consultatif Postgres : deux instances qui démarrent ensemble n'en appliquent aucune deux fois. Le rôle de Robusta Build possède sa base et y crée ses tables.

### CLI API of app `api` — new

Path : `apps/api`. Client code : le mainteneur, qui déploie l'image par `apps/api/deploy/deploy.sh` (story api-deploy), et le développeur en local.

```
docker build -f apps/api/Dockerfile .        # contexte : la racine du dépôt
node apps/api/src/main.ts                     # en local, Node 22.18 ou plus
docker compose -f apps/api/docker-compose.yml up -d   # Postgres local

env  DATABASE_URL   requis   URL Postgres de la base et du rôle de Robusta Build
     CORS_ORIGINS   requis   origines exactes séparées par des virgules ; ni `*` ni joker
     PORT           optionnel, 8080 par défaut ; écoute sur 0.0.0.0

exit 1   variable requise absente, `CORS_ORIGINS` vide ou avec `*`, migration en échec :
         une ligne sur stderr qui nomme la variable ou la migration, sans valeur
stdout   journaux JSON : méthode, motif de route (`/waitlists/rooftop/:token`), statut,
         durée ; jamais l'URL brute, le corps, les en-têtes ni le `detail` d'une erreur Postgres
```

Valeurs attendues de `CORS_ORIGINS` : en prod `https://www.robusta.build,https://robusta.build`, les deux origines du site, toute autre refusée ; en recette `https://epic-robusta-v2--robusta-build.netlify.app`, plus l'origine exacte d'un deploy preview quand il doit appeler l'API ; en local `http://localhost:5173` et `http://localhost:4173`.

### library API of package `waitlist` in app `robusta-build` — new

Path : `apps/robusta-build/src/waitlist`. Client code : la popup `WaitlistPopup` du package `landing`.

```ts
type WaitlistResult = "joined" | "wrong-address" | "failed"

interface WaitlistClient {
  /** envoie email et leurre tels que saisis ; ne lit jamais le leurre */
  join(email: string, website: string): Promise<WaitlistResult>
}
```

Client code, dans `src/landing/WaitlistPopup.tsx` :

```ts
import { waitlistClient } from '@/waitlist/index.ts';

const result = await waitlistClient.join(form.email.value, form.website.value);
setState(result); // "joined" → écran 2 ; "wrong-address" → erreur de champ ; "failed" → ligne de nouvel essai
```

Garanties :

- 200 → `joined`, 422 → `wrong-address` ; tout le reste, erreur réseau, délai de 10 s dépassé, 403, 413, 5xx → `failed`.
- `fetch` en `mode: 'cors'`, `credentials: 'omit'`, `cache: 'no-store'`, vers `${API_ORIGIN}/waitlists/rooftop`.
- `API_ORIGIN` est lu à un seul endroit, `src/waitlist/api-origin.ts`, depuis `process.env.ROBUSTA_API_ORIGIN` que la build écrit en littéral ; `https://api.robusta.build` quand il est vide.

### Static API of app `robusta-build` — modified

Ce que la build publie et que AC-JOINLIST-3 lit dans le HTML de chaque Landing page.

- Carte Rooftop : le bouton `join the waiting list` est un lien `href="#rooftop-waiting-list"`. `HomeTopProps.waitingListHref` garde son nom et reçoit ce fragment de `LandingPage` ; le `mailto:` et `waitingListSubject` disparaissent.
- Popup : deux `div.sk-popup`, `id="rooftop-waiting-list"` et `id="rooftop-waiting-list-done"`, rendus par `LandingPage` après `<main>`, hors de tout `.rb-sec` (handoff C.2). Markup des planches `Waitlist`, `WaitlistDone` et `WaitlistField`, sans les parties de C.3 : ni `is-open`, ni style en ligne, ni import de `HomeTop`, ni `value` ou `readonly` ; un `<form noValidate>` sans `action`, `<button type="submit">`, `autocomplete="email"` sur l'adresse.
- Ouverture, fermeture et passage à l'écran 2 : `:target`, par les règles copiées de `rb-compound.css`, sans `is-open` ; la popup s'ouvre avant l'hydratation. Le script n'envoie que l'adresse ; sur `joined`, il remplace le fragment par `#rooftop-waiting-list-done` avec `location.replace`, sans entrée d'historique : Retour ne rouvre pas le merci. Du handoff, seuls le POST et la redirection 303 disparaissent.
- Ligne de nouvel essai : un `div.sk-field.is-invalid` qui ne contient que `p.sk-field-error`, `role="status"`, dans le formulaire, sous l'erreur d'adresse. Les règles copiées affichent la ligne et la croix ; le lavis doré ne touche que `.sk-input-wrap`, absent de ce conteneur. Aucune règle CSS nouvelle.
- Écran 2 : sans la ligne entre crochets ; `close` mène à `#rooftop`, `while you wait: RB Compound →` à `rbCompoundUrl(locale)`.
- `[PRIVACY NOTICE]` devient un lien sans crochets vers `/privacy`, `/fr/privacy`, `/es/privacy` selon la Locale.
- `scripts/check-seo.mjs` : une liste nommée de pages attendues, les trois chemins de confidentialité, chacun cité avec FIX-JOINLIST-1. Un lien vers une page de cette liste n'est pas un défaut ; tout autre lien vers une page non construite en reste un. FIX-JOINLIST-1 vide la liste en créant la page.
- Champ leurre, dans le `<form>`, après le champ d'adresse :

```html
<div class="rb-offscreen" aria-hidden="true">
  <label for="wl-website">{decoyLabel}</label>
  <input id="wl-website" name="website" type="text" autocomplete="off" tabindex="-1">
</div>
```

- `src/styles/rb-tech.css`, nouvelle feuille : la seule classe `.rb-offscreen`, hors de l'écran par position absolue et décalage négatif, sans `display:none`, `visibility:hidden`, ni largeur de page augmentée. Elle suit `rb-compound.css` dans `STYLESHEETS` de `src/routes/__root.tsx` et entre dans la liste des feuilles de `src/test-support/design-system-css.ts`.
- `ProductsCopy.rooftop` du Site configuration perd `waitingListSubject` et gagne `waitlist: WaitlistCopy`, dans les trois Locales :

```ts
type WaitlistCopy = {
  form: WaitlistFormCopy;  // eyebrow, titre, phrase, libellé, placeholder, bouton,
                           // erreur d'adresse, ligne de nouvel essai, note, lien de confidentialité,
                           // note jaune et ses trois promesses, bénéfices, texte de la croix
  done: WaitlistDoneCopy;  // titre, phrase, bouton close, lien vers RB Compound
  decoyLabel: string;      // « Ne remplissez pas ce champ » dans la Locale
}
```

- Build : `scripts/netlify-build-define.mjs` écrit aussi `ROBUSTA_API_ORIGIN` ; `netlify.toml` le fixe à `https://api-recette.robusta.build` dans `[context.branch-deploy.environment]` et `[context.deploy-preview.environment]`. La production et une build locale sans la variable visent `https://api.robusta.build`.

## Technical Constraints

- Node 22.18 retire les types sans build : `apps/api` exécute ses `.ts` directement, sans `dist` ; ses imports locaux nomment l'extension `.ts`, comme `apps/robusta-build`. Syntaxe effaçable seulement : `erasableSyntaxOnly` dans son `tsconfig.json`, ni `enum` ni propriétés de paramètre.
- Fastify 5 et `pg` 8, un `Pool` par processus. La limite de 4 KiB est le `bodyLimit` de la route ; le refus d'origine se fait dans un hook `onRequest`, avant l'analyse du corps.
- Une erreur `pg` porte l'adresse dans `detail` sur une violation d'unicité : le sérialiseur d'erreur du logger ne garde que `code` et `message` des erreurs Postgres, et les requêtes passent l'adresse en paramètre, jamais dans le texte SQL.
- Postgres 16, celui des machines : le `docker-compose.yml` local sert `postgres:16-alpine`, lié à `127.0.0.1`. Les tests vident les tables avant chaque cas : une seule base locale.
- Image : contexte à la racine, car yarn 4 a besoin de `yarn.lock`, `.yarnrc.yml`, `.yarn/releases` et du `package.json` de chaque workspace pour `yarn workspaces focus @robusta/api --production`. `apps/api/Dockerfile.dockerignore`, lu par BuildKit à côté du Dockerfile, écarte le reste du dépôt. Base `node:22-alpine`, utilisateur `node`.
- `Content-Type: application/json` déclenche un preflight CORS ; `Access-Control-Max-Age` en évite un par envoi.
- Le navigateur n'a pas de `process` : `ROBUSTA_API_ORIGIN` n'existe côté client que par le `define` de Vite, comme `NETLIFY` et `CONTEXT`.
- Sans JavaScript, ou avant l'hydratation, le bouton d'envoi est rendu `disabled` : la soumission implicite (Entrée dans le champ) ne part pas non plus, et l'adresse n'entre jamais dans l'URL. L'hydratation le rend actif.
- Un deploy preview a une origine par numéro : hors de la liste exacte de recette, sa popup affiche la ligne de nouvel essai.
- `scripts/check-seo.mjs` fait échouer la build sur un lien vers une page non construite : le lien de confidentialité ne passe que par sa liste de pages attendues.

## Requirements

### API

- R-JOINLIST-01 : `apps/api`, workspace `@robusta/api`, est une app Node.js qui sert les routes du bloc HTTP ; un `buildServer(config)` construit l'instance sans écouter, pour les tests, et chaque groupe de routes s'y enregistre à part, pour accueillir `/analytics` ensuite.
- R-JOINLIST-02 : `join` décide dans cet ordre : leurre absent, non-chaîne ou non vide après `trim` → quarantaine ; adresse normalisée invalide ou vide → `wrong-address` ; sinon inscription.
- R-JOINLIST-03 : une soumission mise en quarantaine et une inscription reçoivent la même réponse, statut, corps et en-têtes.
- R-JOINLIST-04 : une adresse, une ligne par liste : une inscription répétée, concurrente ou à la casse et aux espaces près garde la ligne et son jeton.
- R-JOINLIST-05 : le jeton de sortie fait 32 octets aléatoires en base64url, unique, absent de toute réponse et de tout journal.
- R-JOINLIST-06 : `DELETE /waitlists/rooftop/{token}` supprime l'inscription du jeton et répond la même chose pour un jeton connu, inconnu ou déjà utilisé.
- R-JOINLIST-07 : la quarantaine garde chaque rejet, date, adresse et leurre tels que reçus, sans unicité ni purge, et n'est lue par aucune route.

### Transport et journaux

- R-JOINLIST-21 : une requête dont l'`Origin` est hors de `CORS_ORIGINS` reçoit 403 avant toute lecture du corps, preflight compris ; une requête sans `Origin` est traitée.
- R-JOINLIST-22 : un corps de plus de 4 KiB reçoit 413, un autre type que JSON 415, un JSON illisible ou qui n'est pas un objet 400.
- R-JOINLIST-23 : aucune réponse ne porte `Set-Cookie`.
- R-JOINLIST-24 : les journaux portent méthode, motif de route, statut et durée, jamais une adresse, un jeton, un corps ni le `detail` d'une erreur Postgres.

### Exploitation

- R-JOINLIST-41 : `apps/api/Dockerfile`, construit depuis la racine du dépôt, produit une image qui démarre avec `DATABASE_URL` et `CORS_ORIGINS`, sous l'utilisateur `node`.
- R-JOINLIST-42 : `apps/api/docker-compose.yml` sert un Postgres 16 local, et rien d'autre.
- R-JOINLIST-43 : le démarrage échoue, code 1, sur une variable requise absente ou un `*` dans `CORS_ORIGINS`, en nommant la variable sans sa valeur.
- R-JOINLIST-44 : les tables de la liste, de la quarantaine et des migrations sont créées par des migrations SQL numérotées sous `apps/api/migrations`, appliquées par l'app à son démarrage, une fois chacune, sous un verrou consultatif.

### Site

- R-JOINLIST-61 : le package `waitlist` de `robusta-build` expose `WaitlistClient` et `waitlistClient`, et traduit les réponses selon son bloc ; `API_ORIGIN` n'est lu qu'à `src/waitlist/api-origin.ts`.
- R-JOINLIST-62 : la build écrit `ROBUSTA_API_ORIGIN` en littéral ; `netlify.toml` le fixe à l'API de recette pour les branch deploys et les deploy previews ; vide, il vaut `https://api.robusta.build`.
- R-JOINLIST-63 : `WaitlistPopup` reproduit les planches `Waitlist`, `WaitlistDone` et `WaitlistField` à côté de `<main>`, hors de `.rb-sec`, sans les parties de C.3, sans la ligne entre crochets de l'écran 2, avec le lien de confidentialité de sa Locale.
- R-JOINLIST-64 : la popup a cinq états, `idle`, `sending`, `wrong-address`, `failed`, `joined`. `sending` rend le bouton `disabled` : un double clic n'envoie qu'une requête. Une adresse que `input.validity` refuse passe à `wrong-address` sans requête. `failed` garde l'adresse et affiche la ligne de nouvel essai ; toute saisie efface `wrong-address` et `failed`. `joined` remplace le fragment par `#rooftop-waiting-list-done` avec `location.replace` et met le focus sur le titre de l'écran 2. Ouverture et fermeture restent à `:target`, sans script.
- R-JOINLIST-65 : le champ leurre suit le markup du bloc Static, sans `required`, `type="hidden"`, attribut `hidden`, style en ligne ni mot `honeypot` ; son libellé vient de `decoyLabel`.
- R-JOINLIST-66 : `rb-tech.css` ne porte que `.rb-offscreen`, chargée après `rb-compound.css` ; `rb-compound.css` reste à l'empreinte `65e6cbc444c3`.
- R-JOINLIST-67 : `WaitlistCopy` existe en `en`, `fr`, `es` : l'anglais des planches tel quel, le français et l'espagnol écrits ; `waitingListSubject` et le `mailto:` de la carte Rooftop disparaissent.
- R-JOINLIST-68 : `features/joinlist/prompt-design-joinlist-<date>.md` dit à Claude Design, selon le skill `claude-design`, ce que le code a fait d'abord : la ligne de nouvel essai et son rendu, le champ leurre et `.rb-offscreen`, le lien de confidentialité, la ligne entre crochets retirée.
- R-JOINLIST-69 : `scripts/check-seo.mjs` porte une liste nommée des pages attendues, `/privacy`, `/fr/privacy`, `/es/privacy`, chacune citée avec FIX-JOINLIST-1 ; un lien vers l'une d'elles ne fait pas échouer la build, tout autre lien vers une page non construite si.

### Tests

- R-JOINLIST-81 : les tests de `apps/api` passent par vitest, `buildServer` et `inject`, sur le Postgres du `docker-compose.yml`, et capturent le flux du logger pour y chercher l'adresse.
- R-JOINLIST-82 : le test de bout en bout vit dans `apps/robusta-build/e2e`, lancé par le script `test:e2e` et `playwright.config.ts` ; vitest ne le ramasse pas. Il sert `dist/client`, construit avec `ROBUSTA_API_ORIGIN=http://localhost:8787`, sur le port 4173, l'API sur 8787, jamais le 5173 du serveur de dev ; il lit la base par `pg`, dépendance de développement du site, sans importer de code de `apps/api`.
- R-JOINLIST-83 : les specs du site couvrent le markup du champ leurre dans les trois Locales et les règles de `.rb-offscreen` ; la spec `guardrails` reconnaît les classes de `rb-tech.css`.

## Acceptance Criteria

AC-JOINLIST-4 n'existe pas : un numéro retiré n'est jamais réattribué.

- AC-JOINLIST-1 : Given la popup ouverte dans un navigateur, le champ leurre vide et une adresse valide, When le visiteur envoie, Then l'adresse est enregistrée une fois, l'écran de remerciement s'affiche sans quitter la page, et un test de bout en bout (Playwright, dépendance de développement de `apps/robusta-build`) qui passe par le vrai formulaire, le site construit et l'API sur le Postgres local retrouve l'inscription en base
- AC-JOINLIST-2 : Given une requête dont le champ leurre n'est pas vide après `trim`, ou absent, When le serveur la traite, Then rien n'entre dans la liste, et le statut et le corps de la réponse sont identiques à ceux de AC-JOINLIST-1 ; la soumission est gardée en quarantaine avec sa date et son adresse, sans purge, et aucune adresse n'apparaît dans les journaux
- AC-JOINLIST-3 : Given la page de chaque Locale, When on lit son HTML, Then le champ est un `input` texte nommé `website`, hors de l'écran par une classe au nom neutre, avec `autocomplete="off"`, `tabindex="-1"`, sans `required`, dans un conteneur `aria-hidden="true"`, sans `display:none`, `visibility:hidden`, `hidden`, style en ligne ni mot `honeypot` ; son libellé existe en `en`, `fr` et `es`
- AC-JOINLIST-5 : Given la popup à 360 px et sur desktop, au clavier et à un lecteur d'écran, When elle s'ouvre et qu'on la parcourt, Then la tabulation ne s'arrête jamais sur le champ leurre, le lecteur d'écran ne l'annonce ni ne le lit, le champ est invisible, sans défilement horizontal ni décalage de mise en page ; et le remplissage automatique de Chrome, de Firefox, de Safari et d'un gestionnaire de mots de passe le laisse vide (test manuel)
- AC-JOINLIST-6 : Given l'ouverture de la popup et un envoi, When on observe le réseau et le stockage du navigateur, Then les seules requêtes vont à `robusta.build` et à l'API de Robusta Build, aucun script externe n'est chargé, aucun cookie n'est posé ni lu (la réponse de l'API sans `Set-Cookie`), et un appel direct à l'API avec le champ rempli est rejeté comme dans AC-JOINLIST-2 : la décision ne dépend d'aucun code du navigateur
- AC-JOINLIST-7 : Given les cas limites, When on les rejoue, Then :
  - Saisie : un champ fait d'espaces seuls est vide, l'inscription est enregistrée ; une adresse invalide et un champ vide montrent l'état « adresse fausse » de la popup et n'enregistrent rien ; `Ada@Example.com` déjà inscrite et `ada@example.com ` envoyée donnent toujours une ligne et le même jeton ; la même adresse envoyée deux fois, ou un double clic sur le bouton, donne une ligne et un seul remerciement
  - Leurre : un champ rempli avec une adresse invalide reçoit la même réponse que le succès, rien n'entre dans la liste ; un champ absent est traité comme un champ rempli (réponse du succès, rien dans la liste, quarantaine) ; une soumission leurre portant l'adresse d'un abonné réel laisse l'abonné et son jeton intacts, seule la quarantaine grandit ; 10 000 leurres du même bot laissent la liste intacte ; une régression du front qui remplirait le champ fait échouer le test de AC-JOINLIST-1
  - Réseau : une origine autre que `https://www.robusta.build` et `https://robusta.build` en prod est refusée par CORS ; une API injoignable ou en 5xx laisse la popup ouverte, l'adresse gardée, la ligne de nouvel essai affichée et aucun remerciement ; sans JavaScript, le bouton n'envoie rien et l'adresse n'entre jamais dans l'URL
- AC-JOINLIST-8 : Given une adresse inscrite et son jeton de sortie, When la route de sortie reçoit le jeton, Then l'adresse n'est plus dans la liste et un second appel reçoit la même réponse ; un jeton inconnu reçoit cette réponse sans rien retirer, et la route n'accepte aucune adresse seule : on ne retire pas l'adresse d'un tiers ; si l'adresse se réinscrit ensuite, elle est dans la liste avec un nouveau jeton et l'ancien reste inconnu

Edge cases to test :

- Un leurre qui n'est pas une chaîne (nombre, objet, `null`) est un leurre rempli : quarantaine et réponse du succès.
- Une soumission leurre à l'adresse d'un abonné, puis une sortie par son jeton : l'abonné sort, la quarantaine garde sa ligne.
- Une adresse sortie puis réinscrite : l'ancien jeton reçoit la réponse de sortie et ne retire pas la nouvelle inscription.
- La base injoignable pendant un `join` : 500, rien en quarantaine ni dans la liste, et la popup affiche la ligne de nouvel essai.
- Après `failed`, un nouvel envoi qui réussit montre l'écran 2 et retire la ligne de nouvel essai.

## Dependencies

- Depends on : Dep 1 à 4 de [la story](./joinlist.story.md#dependencies). Ce design y ajoute les valeurs de `DATABASE_URL` et `CORS_ORIGINS` par machine, `robusta-machine` en prod et `robusta-recette-machine` en recette, et le rôle propriétaire de sa base, qui y crée ses tables par migrations.
- Blocks : la mise en ligne de la popup attend FIX-JOINLIST-1 (page de confidentialité) ; la promesse « one click to leave the list » attend FIX-JOINLIST-2 ([joinlist.fix.md](./joinlist.fix.md)).

