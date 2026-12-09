---
lastUpdate: '2026-12-01'
feature: micro-intro-visits
infix: HELLOVISITS
---

# Brainstorm : micro-intro-visits

Participants: bsman (autonomous)

> **Note:** Tous les axes sont traités en autonomie par bsman. Les décisions sont marquées **Décision (autonome):** pour relecture.

Source : `features/micro-intro-visits/micro-intro-visits.story.md`. Code lu : `apps/robusta-build/netlify.toml`, `scripts/prerender-pages.mjs`, `vite.config.ts`, `src/landing/HelloBand.tsx`, `src/components/SiteLink.tsx`, `scripts/emit-site-files.mjs`.

---

## Challenge des Acceptance Criteria

Verdicts, en langage métier et testables par `curl` sur un draft.

- AC-HELLOVISITS-1 : testable, suffisant. Rien à ajouter.
- AC-HELLOVISITS-2 : testable. Deux comportements (augmenter, ne rien poser) dans un seul critère : acceptable, ils partagent la ligne de règle.
- AC-HELLOVISITS-3 : testable, suffisant. « écrit quatre fois au plus » se vérifie par une suite de requêtes, pas par une requête seule.
- AC-HELLOVISITS-4 : testable. Rédigé en termes d'en-têtes HTTP plutôt qu'en langage métier ; c'est le contrat des deux cookies, on le garde.
- AC-HELLOVISITS-5 : testable mais dense (cinq assertions : clé de cache, `Set-Cookie` hors cache, redemande, requête conditionnelle). À scinder par storyman en deux : cache partagé, requête conditionnelle. « cache partagé » ne dit pas lequel : le CDN Netlify.
- AC-HELLOVISITS-6 : testable, mais mélange trois sujets (autres pages sans cookie, liens vers la home, page de confidentialité et absence d'interface). À scinder.
- AC-HELLOVISITS-7 : six situations dans un critère. La dernière (« aucune statistique ») n'est vérifiable que si l'on sait ce qu'est une statistique : voir le risque sur `web-analytics-epic`.

Cas limites métier que les AC manquent, proposés à storyman :

- Given une home sans bandeau hydratée, When le visiteur ouvre un article par un lien du site puis revient avec le bouton Retour du navigateur, Then la home reste sans bandeau, sans clignotement.
- Given une requête vers `robusta-build.netlify.app` ou vers `/en` (redirection 301), When la réponse est la redirection, Then aucun `Set-Cookie` : seule la réponse 200 de la home compte.
- Given `/fr` et `/fr/` (idem `/es`), When ils sont demandés, Then même règle, même compteur.
- Given l'adresse interne de la version sans bandeau demandée directement (par un visiteur ou un robot), When elle répond, Then elle ne pose aucun `Set-Cookie`, ne compte aucune visite, et se déclare non indexable.
- Given un navigateur qui précharge la home (prefetch, aperçu), When la requête `GET` part, Then elle compte comme une visite : à écrire noir sur blanc, ou à exclure.
- Given un visiteur sur un deploy preview ou un branch deploy, When il y revient, Then son compteur est celui de cet hôte seul (cookie sans `Domain`) ; il ne passe pas à la production.
- Given un visiteur à `rb_visits=4` dont la valeur est corrompue ensuite (`04`, ` 4`), When il revient, Then il retombe à la ligne « illisible » : bandeau et `rb_visits=1`. À assumer, déjà impliqué par AC-4.

---

## 1. Product Role

**Problème:** la home explique ce qu'est le site à chaque visite, y compris à qui l'a déjà vue trois fois.

**Décision (autonome):** une règle de présentation par visiteur, sans identité : elle choisit entre deux versions de la même page. Ce n'est pas de l'analytics, pas du consentement, pas de la personnalisation.

**Rationale:** deux cookies sans identifiant ne servent qu'à cette règle.

---

## 2. Target Audience

**Décision (autonome):** le visiteur qui revient (lecteur d'articles, prospect), plus les crawlers et navigateurs sans cookie, qui voient toujours le bandeau.

**Rationale:** la règle ne change rien pour qui n'a pas de cookie ; elle ne dégrade aucun cas.

---

## 3. Core Problem

**Décision (autonome):** après trois visites, le bandeau est du bruit. Le coût est la décision à la requête, que le dépôt n'a pas aujourd'hui (`netlify.toml` : ni fonction, ni en-tête, ni plugin).

**Rationale:** le vrai travail est d'introduire du code à la requête sur un site servi en fichiers.

---

## 4. Unique Value Proposition

**Décision (autonome):** pas de bandeau de cookies, pas de script, pas de bouton ; la home s'adapte sans que le visiteur le sache.

**Rationale:** décidé par Nicolas (B.1), non rouvert.

---

## 5. Functional Scope

In :

- la décision à la requête sur `GET /`, `/fr`, `/es` ;
- deux versions prérendues de la home par Locale ;
- les deux cookies et leurs attributs ;
- liens vers la home en navigation complète ;
- une ligne sur les cookies dans `/privacy`, `/fr/privacy`, `/es/privacy`.

Out : tout autre `Set-Cookie`, tout script ajouté, toute interface de consentement, toute mesure d'audience, tout identifiant.

**Décision (autonome):** périmètre tel que la story, sans ajout.

**Rationale:** l'histoire est fermée par le handoff.

---

## 6. Core Features

### Feature: Décision de version à la requête

**Capability:** lire `rb_visits` et `rb_seen`, appliquer la table, choisir la version de la home, poser les `Set-Cookie`.

**Acceptance Criteria:** AC-HELLOVISITS-1, -2, -3, -4 (de la story)

**Test Approach:** tests unitaires (vitest) de la règle pure sur toute la table, y compris valeurs illisibles ; `curl` sur un draft deploy pour les en-têtes réels, par Locale.

---

### Feature: Deux versions prérendues de la home

**Capability:** le build écrit la home de chaque Locale avec et sans bandeau ; la version sans bandeau a une adresse interne non indexable.

**Acceptance Criteria:** AC-HELLOVISITS-7 (canonique et sitemap), AC-HELLOVISITS-1 (version avec bandeau par défaut)

- Proposé à storyman : le cas de l'adresse interne demandée directement, ci-dessus.

**Test Approach:** `check-seo` et `emit-site-files` étendus (adresse absente du sitemap, canonical de la home) ; comparaison des deux HTML d'une Locale : seul le bandeau diffère.

---

### Feature: Cache et requête conditionnelle

**Capability:** le CDN ne sert jamais un `Set-Cookie` en cache ; la clé dépend de la version ; la requête conditionnelle ne produit pas de 304 faux.

**Acceptance Criteria:** AC-HELLOVISITS-5 (à scinder, voir challenge)

**Test Approach:** deux `curl` en suite (`rb_visits=1` puis `rb_visits=2`) puis requête avec `If-None-Match`, sur un draft.

---

### Feature: Liens vers la home en navigation complète

**Capability:** un lien vers la home depuis une autre page charge le document.

**Acceptance Criteria:** AC-HELLOVISITS-6

**Test Approach:** test de composant sur `SiteLink` (le lien vers une landing page porte `reloadDocument`) ; test e2e Playwright : clic depuis un article, requête de document observée.

---

### Feature: Mention dans la page de confidentialité

**Capability:** une ligne sur `rb_visits`, `rb_seen` et leur durée, dans les trois Locales.

**Acceptance Criteria:** AC-HELLOVISITS-6

**Test Approach:** `check:translations` et test de la page copy ; relecture de Nicolas avant commit (circuit de la story).

---

## 7. Critical Edge Cases

Voir la liste proposée à storyman en tête de document. Le plus lourd : l'hydratation de la version sans bandeau (Gap-HELLOVISITS-1).

**Décision (autonome):** la liste proposée suffit ; aucun cas de validation d'entrée n'est retenu.

**Rationale:** la table de la story couvre les valeurs de cookie ; les cas restants sont des situations de domaine.

---

## 8. Non-Functional Constraints

- Sécurité : cookies `Secure; HttpOnly; SameSite=Lax`, sans `Domain` ; une valeur reçue n'est jamais réécrite (pas d'injection d'en-tête).
- Performance : l'edge function s'exécute avant le cache sur chaque requête de home ; elle ne fait ni appel réseau ni lecture de corpus.
- Coût : une invocation d'edge function par `GET` de home, voir OQ-HELLOVISITS-5.
- Conformité : cookies strictement liés à une préférence d'affichage sans identifiant ; la ligne de `/privacy` les déclare. L'exemption de consentement relève du handoff (B.1), pas de ce brainstorm.

**Décision (autonome):** `Cache-Control: private, no-cache` sur la réponse de la home, et suppression de `If-None-Match` de la requête transmise quand la réponse pose un cookie, pour que ces réponses soient toujours des 200 (voir OQ-HELLOVISITS-2).

**Rationale:** `no-cache` redemande le document sans interdire le 304 des réponses sans cookie.

---

## 9. External Dependencies

- Netlify Edge Functions (runtime Deno, déclaration dans `netlify.toml`) : exécutées avant le cache, peuvent lire les cookies, réécrire vers un fichier publié et ajouter des en-têtes. Alternative écartée : un redirect avec condition `Cookie` de `netlify.toml`, qui ne pose aucun `Set-Cookie`.
- CDN Netlify : cache durable par chemin ; la clé suit l'adresse réécrite, donc la version.
- Netlify CLI (`npx netlify-cli`) : draft deploy seulement, jamais `--prod`.

**Décision (autonome):** une edge function versionnée dans le dépôt.

**Rationale:** seul mécanisme de l'hébergeur qui lit et écrit des cookies sans service tiers.

---

## 10. Major Risks

- Hydratation : une page prérendue sans bandeau s'hydrate avec le code du site, qui rend le bandeau si rien ne le dit au client (Gap-HELLOVISITS-1).
- Redirections : une edge function passe avant les règles de redirection ; elle ne doit agir que sur une réponse 200 de la home, jamais sur le 301 de `robusta-build.netlify.app` ni sur `/en`.
- Cohérence avec `features/web-analytics-epic` : l'epic annonce « pas de cookie » et une ligne de pied de page, et définit sa propre « fin de visite ». Ces cookies existent ; la ligne de confidentialité et le mot « visite » sont à rapprocher. À relever auprès d'epicman, hors de cette story.
- Réécriture sans effet visible : une règle fausse n'est visible que par `curl` ; d'où la vérification sur draft par Locale.
- Dev local : `vite dev` n'applique ni `netlify.toml` ni edge function ; la décision ne se voit qu'avec `netlify dev` ou un draft.

**Décision (autonome):** vérification systématique sur un draft deploy avant le commit de clôture.

**Rationale:** c'est la seule vue du comportement réel du CDN.

---

## 11. Boundaries

Un seul zoom : les packages de l'app `robusta-build`, plus l'API HTTP qu'elle expose.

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
  200 : la home de la Locale, avec ou sans bandeau
  Set-Cookie : rb_visits et rb_seen selon la règle, jamais en cache
  Cache-Control : private, no-cache
GET /no-hello  |  /fr/no-hello  |  /es/no-hello   [new, adresse interne, nom à fixer]
  200 : la home sans bandeau ; aucun Set-Cookie ; non indexable ; canonical = la home
  Pas lié, absent du sitemap.
```

### library API of package `hello-visits` in app `robusta-build` — new

Client code : l'edge function. Aucune autre app ou module ne le lit.

```ts
type HelloDecision      // version à servir, cookies à poser
enum HelloVersion { WithBand, WithoutBand }

interface HelloVisitsRule {
  /** lit l'en-tête Cookie reçu, applique la table de la story ; ne lève jamais */
  decide(cookieHeader: string | null): HelloDecision;
}
```

Les constantes (`3`, `1800`, `15552000`) vivent dans ce package, à un seul endroit. Les noms (`hello-visits`, `no-hello`) sont des propositions : grep du code, rien d'existant à réutiliser.

### library API of package `landing` in app `robusta-build` — modified

Client code : routes de la home.

```ts
interface HelloBand {
  /** rend le bandeau ou rien, selon une marque du document lue au rendu serveur et à l'hydratation */
  render(locale: string): Element | null;
}
```

Existant : `HelloBand` dans `src/landing/HelloBand.tsx`, aujourd'hui sans condition.

### library API of package `components` in app `robusta-build` — modified

```ts
interface SiteLink {
  /** un href qui est une landing page est rendu en navigation complète (reloadDocument) */
  render(href: string): Element;
}
```

Existant : `SiteLink` dans `src/components/SiteLink.tsx`, aujourd'hui toujours un `Link` du routeur.

Sens des dépendances : edge function → `hello-visits` ; routes → `landing`, `components` ; rien ne dépend de l'edge function. Le build (`scripts/prerender-pages.mjs`, `emit-site-files.mjs`) gagne la liste des adresses internes et leur exclusion du sitemap.

**Décision (autonome):** la règle est un package pur de l'app, testable sans Netlify ; l'edge function n'est qu'un adaptateur.

**Rationale:** la table est testable par vitest sans runtime Deno ni réseau.

---

## Open Questions & Gaps

---

## Next Steps

- `rbc:storyman update micro-intro-visits avec brainstorm` : scinder AC-5 et AC-6, ajouter les cas limites proposés, replier OQ-2 à OQ-4 une fois signés.
- designman : fixer le mécanisme de marque du document (Gap-1), la liste des adresses internes dans `prerender-pages` et `emit-site-files`, la lecture du `Cookie` et le rejet des réponses non 200 dans l'edge function.
- epicman, hors story : rapprocher `web-analytics-epic` (« pas de cookie », définition d'une visite) des deux cookies.
- Après le code : vérification `curl` sur un draft deploy (`npx netlify-cli`, jamais `--prod`), puis réponse sur le fil canvas.
