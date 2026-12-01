---
lastUpdate: '2026-12-01'
feature: joinlist
infix: JOINLIST
status: SUBMITTED
statusDate: '2026-11-29'
commit: 'c1f888f'
reintegration: '2026-11-29'
---

# Story : Rejoindre la liste d'attente de Rooftop depuis la popup, sans bots

## Story

En tant que visiteur de robusta.build, je veux laisser mon adresse dans la popup de la carte Rooftop et voir le merci sans quitter la page, afin d'être prévenu le jour où Rooftop ouvre, et pouvoir quitter la liste. En tant que Robusta Build, je veux que les bots qui remplissent tous les champs d'un formulaire n'entrent pas dans la liste, sans aucune friction pour un vrai visiteur.

## Contexte & objectif

La popup de la carte Rooftop envoie l'adresse en `fetch` à l'app `apps/api` (Fastify, Postgres), qui décide seule du champ leurre `website`, garde les rejets en quarantaine sans purge et sert la sortie de liste par adresse ou par jeton. Aucun tiers, aucun cookie, aucun email envoyé. Le détail : `joinlist.design.md`.

## Livré

### Exigences

- R-JOINLIST-01 : `apps/api`, workspace `@robusta/api`, est une app Node.js qui sert les routes du bloc HTTP ; un `buildServer(config)` construit l'instance sans écouter, pour les tests, et chaque groupe de routes s'y enregistre à part, pour accueillir `/analytics` ensuite.
- R-JOINLIST-02 : `join` décide dans cet ordre : leurre absent, non-chaîne ou non vide après `trim` → quarantaine ; adresse normalisée invalide ou vide → `wrong-address` ; sinon inscription.
- R-JOINLIST-03 : une soumission mise en quarantaine et une inscription reçoivent la même réponse, statut, corps et en-têtes.
- R-JOINLIST-04 : une adresse, une ligne par liste : une inscription répétée, concurrente ou à la casse et aux espaces près garde la ligne et son jeton.
- R-JOINLIST-05 : le jeton de sortie fait 32 octets aléatoires en base64url, unique, absent de toute réponse et de tout journal.
- R-JOINLIST-06 : `DELETE /waitlists/rooftop/{token}` supprime l'inscription du jeton et répond la même chose pour un jeton connu, inconnu ou déjà utilisé. `POST /waitlists/rooftop/leave` retire l'adresse reçue : 200 pour une adresse retirée ou inconnue, 422 pour une adresse invalide (FIX-JOINLIST-2, story leavelist).
- R-JOINLIST-07 : la quarantaine garde chaque rejet, date, adresse et leurre tels que reçus, sans unicité ni purge, et n'est lue par aucune route.
- R-JOINLIST-21 : une requête dont l'`Origin` est hors de `CORS_ORIGINS` reçoit 403 avant toute lecture du corps, preflight compris ; une requête sans `Origin` est traitée.
- R-JOINLIST-22 : un corps de plus de 4 KiB reçoit 413, un autre type que JSON 415, un JSON illisible ou qui n'est pas un objet 400.
- R-JOINLIST-23 : aucune réponse ne porte `Set-Cookie`.
- R-JOINLIST-24 : les journaux portent méthode, motif de route, statut et durée, jamais une adresse, un jeton, un corps ni le `detail` d'une erreur Postgres.
- R-JOINLIST-41 : `apps/api/Dockerfile`, construit depuis la racine du dépôt, produit une image qui démarre avec `DATABASE_URL` et `CORS_ORIGINS`, sous l'utilisateur `node`.
- R-JOINLIST-42 : `apps/api/docker-compose.yml` sert un Postgres 16 local, et rien d'autre.
- R-JOINLIST-43 : le démarrage échoue, code 1, sur une variable requise absente ou un `*` dans `CORS_ORIGINS`, en nommant la variable sans sa valeur.
- R-JOINLIST-44 : les tables de la liste, de la quarantaine et des migrations sont créées par des migrations SQL numérotées sous `apps/api/migrations`, appliquées par l'app à son démarrage, une fois chacune, sous un verrou consultatif.
- R-JOINLIST-61 : le package `waitlist` de `robusta-build` expose `WaitlistClient` et `waitlistClient`, et traduit les réponses selon son bloc ; `API_ORIGIN` n'est lu qu'à `src/waitlist/api-origin.ts`.
- R-JOINLIST-62 : la build écrit `ROBUSTA_API_ORIGIN` en littéral ; `netlify.toml` le fixe à l'API de recette pour les branch deploys et les deploy previews ; vide, il vaut `https://api.robusta.build`.
- R-JOINLIST-63 : `WaitlistPopup` reproduit les planches `Waitlist`, `WaitlistDone` et `WaitlistField` à côté de `<main>`, hors de `.rb-sec`, sans les parties de C.3, sans la ligne entre crochets de l'écran 2, avec le lien de confidentialité de sa Locale.
- R-JOINLIST-64 : la popup a cinq états, `idle`, `sending`, `wrong-address`, `failed`, `joined`. `sending` rend le bouton `disabled` : un double clic n'envoie qu'une requête. Une adresse que `input.validity` refuse passe à `wrong-address` sans requête. `failed` garde l'adresse et affiche la ligne de nouvel essai ; toute saisie efface `wrong-address` et `failed`. `joined` remplace le fragment par `#rooftop-waiting-list-done` avec `location.replace` et met le focus sur le titre de l'écran 2. Ouverture et fermeture restent à `:target`, sans script.
- R-JOINLIST-65 : le champ leurre suit le markup du bloc Static, sans `required`, `type="hidden"`, attribut `hidden`, style en ligne ni mot `honeypot` ; son libellé vient de `decoyLabel`.
- R-JOINLIST-66 : `rb-tech.css` ne porte que `.rb-offscreen`, chargée après `rb-compound.css` ; `rb-compound.css` reste à l'empreinte `65e6cbc444c3`.
- R-JOINLIST-67 : `WaitlistCopy` existe en `en`, `fr`, `es` : l'anglais des planches tel quel, le français et l'espagnol écrits ; `waitingListSubject` et le `mailto:` de la carte Rooftop disparaissent.
- R-JOINLIST-68 : `features/joinlist/prompt-design-joinlist-<date>.md` dit à Claude Design, selon le skill `claude-design`, ce que le code a fait d'abord : la ligne de nouvel essai et son rendu, le champ leurre et `.rb-offscreen`, le lien de confidentialité, la ligne entre crochets retirée.
- R-JOINLIST-69 : `scripts/check-seo.mjs` porte une liste nommée des pages attendues, `/privacy`, `/fr/privacy`, `/es/privacy`, un lien vers l'une d'elles ne fait pas échouer la build, tout autre lien vers une page non construite si. Les trois pages `/privacy` existent depuis leavelist, ainsi que `/leave`, `/fr/leave`, `/es/leave` (`noindex`).
- R-JOINLIST-81 : les tests de `apps/api` passent par vitest, `buildServer` et `inject`, sur le Postgres du `docker-compose.yml`, et capturent le flux du logger pour y chercher l'adresse.
- R-JOINLIST-82 : le test de bout en bout vit dans `apps/robusta-build/e2e`, lancé par le script `test:e2e` et `playwright.config.ts` ; vitest ne le ramasse pas. Il sert `dist/client`, construit avec `ROBUSTA_API_ORIGIN=http://localhost:8787`, sur le port 4173, l'API sur 8787, jamais le 5173 du serveur de dev ; il lit la base par `pg`, dépendance de développement du site, sans importer de code de `apps/api`.
- R-JOINLIST-83 : les specs du site couvrent le markup du champ leurre dans les trois Locales et les règles de `.rb-offscreen` ; la spec `guardrails` reconnaît les classes de `rb-tech.css`.

### Critères d'acceptation

AC-JOINLIST-4 n'existe pas : un numéro retiré n'est jamais réattribué.

- AC-JOINLIST-1 : Given la popup ouverte dans un navigateur, le champ leurre vide et une adresse valide, When le visiteur envoie, Then l'adresse est enregistrée une fois, l'écran de remerciement s'affiche sans quitter la page, et un test de bout en bout (Playwright, dépendance de développement de `apps/robusta-build`) qui passe par le vrai formulaire, le site construit et l'API sur le Postgres local retrouve l'inscription en base
- AC-JOINLIST-2 : Given une requête dont le champ leurre n'est pas vide après `trim`, ou absent, When le serveur la traite, Then rien n'entre dans la liste, et le statut et le corps de la réponse sont identiques à ceux de AC-JOINLIST-1 ; la soumission est gardée en quarantaine avec sa date et son adresse, sans purge, et aucune adresse n'apparaît dans les journaux
- AC-JOINLIST-3 : Given la page de chaque Locale, When on lit son HTML, Then le champ est un `input` texte nommé `website`, hors de l'écran par une classe au nom neutre, avec `autocomplete="off"`, `tabindex="-1"`, sans `required`, dans un conteneur `aria-hidden="true"`, sans `display:none`, `visibility:hidden`, `hidden`, style en ligne ni mot `honeypot` ; son libellé existe en `en`, `fr` et `es`
- AC-JOINLIST-5 : Given la popup à 360 px et sur desktop, au clavier et à un lecteur d'écran, When elle s'ouvre et qu'on la parcourt, Then la tabulation ne s'arrête jamais sur le champ leurre, le lecteur d'écran ne l'annonce ni ne le lit, le champ est invisible, sans défilement horizontal ni décalage de mise en page ; et le remplissage automatique de Chrome, de Firefox, de Safari et d'un gestionnaire de mots de passe le laisse vide (test manuel)
- AC-JOINLIST-6 : Given l'ouverture de la popup et un envoi, When on observe le réseau et le stockage du navigateur, Then les seules requêtes vont à `robusta.build` et à l'API de Robusta Build, aucun script externe n'est chargé, aucun cookie n'est posé ni lu (la réponse de l'API sans `Set-Cookie`), et un appel direct à l'API avec le champ rempli est rejeté comme dans AC-JOINLIST-2 : la décision ne dépend d'aucun code du navigateur
- AC-JOINLIST-7 : Given les cas limites, When on les rejoue, Then la saisie, le leurre et le réseau se comportent comme décrit dans la story d'origine (commit c1f888f)
- AC-JOINLIST-8 : Given une adresse inscrite et son jeton de sortie, When la route de sortie reçoit le jeton, Then l'adresse n'est plus dans la liste et un second appel reçoit la même réponse ; un jeton inconnu reçoit cette réponse sans rien retirer ; la sortie par adresse (`POST /waitlists/rooftop/leave`) retire l'adresse de la même façon, et n'importe qui peut retirer une adresse, risque accepté (FIX-JOINLIST-2) ; si l'adresse se réinscrit ensuite, elle est dans la liste avec un nouveau jeton et l'ancien reste inconnu

Reste à faire : le test manuel du remplissage automatique de AC-JOINLIST-5 (Chrome, Firefox, Safari, gestionnaire de mots de passe) n'est pas joué ; `prompt-design-joinlist-2026-11-29.md` n'est pas envoyé à Claude Design.

Limite connue, hors périmètre : aucun outil ne lit les adresses inscrites (tables `waitlist_entry` et `waitlist_quarantine` de la base `robusta_build`) ; une story de lecteur de base est à écrire dans le dépôt infra.

## Boundaries


```
  visiteur ──→ app robusta-build [modified] ──HTTP──→ app api [new, cette story]
                                                         │ SQL
                                                         ↓
                                          Postgres de la machine
                                          (base et rôle de Robusta Build)
```

### HTTP API of app `api` — new

Routes créées par cette story, avec l'app, son CORS, son `Dockerfile` et son `docker-compose.yml` local. L'app portera aussi d'autres routes plus tard, dont `/analytics` (web-analytics-epic).

```
POST /waitlists/rooftop
Content-Type: application/json
body    { "email": string, "website": string }   // "website" : le champ leurre
200     inscription enregistrée, leurre rempli ou absent : même statut, même corps
413     corps trop gros
422     adresse invalide, champ leurre vide
403     origine refusée par CORS

POST /waitlists/rooftop/leave
body    { "email": string }
200     adresse retirée, ou inconnue : même statut, même corps
422     adresse invalide

DELETE /waitlists/rooftop/{token}     // sortie de la liste par jeton
200     adresse retirée, ou jeton inconnu : même statut, même corps
```

### library API of package `waitlist` in app `robusta-build` — new

Client code : la popup de `HomeTop`.

```ts
type WaitlistResult = "joined" | "wrong-address" | "failed"

interface WaitlistClient {
  /** envoie email et leurre tels que saisis ; ne lit jamais le leurre */
  join(email: string, website: string): Promise<WaitlistResult>
}
```

`failed` (API injoignable ou 5xx) affiche la ligne de nouvel essai, popup ouverte.

### Static API of app `robusta-build` — modified

`rb-tech.css` : une classe hors de l'écran, chargée après `rb-compound.css`, sans effet visible. `seopyramids.config.ts` : textes de la popup, ligne de nouvel essai et libellé du leurre en `en`, `fr`, `es`. L'adresse de l'API est un réglage de build lu à un seul endroit. `waitingListSubject` et le lien `mailto:` de la carte Rooftop disparaissent. `scripts/check-seo.mjs` : liste nommée des pages attendues, vide depuis que les pages de confidentialité existent.

## Décisions

- 2026-11-29 : les routes de l'API ne portent que `/waitlists/rooftop` ; `/analytics` vient de web-analytics-epic. Pourquoi : l'app est celle de tout Robusta Build.
- 2026-12-01 : la page de confidentialité et la sortie par adresse sont livrées par la story leavelist ; `joinlist.fix.md` est CLOSED (FIX-JOINLIST-1 à 3). Réf : FIX-JOINLIST-2.

## Documentation updates

- changed `apps/robusta-build/README.md` : le bouton de la carte Rooftop, l'adresse de l'API, `test:e2e`
- changed `apps/robusta-build/robusta-build.archi.md` : package `waitlist`, `rb-tech.css`, lien vers l'API
- changed `ubiquitous-language.md` : liste d'attente, champ leurre, jeton de sortie
- changed `business-rules.md` : BR-ROBUSTA-2 (aucun tiers, aucun cookie, décision côté serveur) et BR-ROBUSTA-3 (sortie par adresse)
- created `apps/api/README.md` et `apps/api/api.archi.md`
- changed `root.archi.md` et `README.md` (racine) : `apps/api` entre dans la carte des apps
- `CLAUDE.md` (racine) : à faire à la main, il porte un travail non commité ; le texte proposé est dans le rapport de submit

## Dependencies

Livrées : l'API est déployée par `apps/api/deploy/deploy.sh <recette|prod>` (story api-deploy). Recette `https://api.recette.robusta.build`, prod `https://api.robusta.build`, déployée le 2026-12-01 (image 3ae901e2fbc8) derrière le Caddy partagé ; contrôlés : preflight CORS 204 depuis `https://www.robusta.build`, inscription 200, sortie 200. La popup inscrit pour de bon sur www.robusta.build.

Stories liées, hors périmètre : limite de débit sur l'endpoint, vérification MX du domaine, liste de domaines jetables, double opt-in, lecteur de la base.
