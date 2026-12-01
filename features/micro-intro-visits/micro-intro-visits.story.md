---
lastUpdate: '2026-12-01'
feature: micro-intro-visits
infix: HELLOVISITS
status: ACTIVE
---

# Story : Le bandeau « new here? » de la home disparaît à la quatrième visite

## Story

En tant que visiteur qui revient sur robusta.build, je veux que la home cesse de
m'expliquer ce qu'est le site une fois que je l'ai vue trois fois, sans qu'on me
demande quoi que ce soit. En tant que Robusta Build, je veux que ce choix se
fasse à la requête par deux cookies, sans script dans la page et sans bandeau de
consentement.

## Contexte & objectif

Le bandeau `.rb-hello` et le drapeau anglais (parties A et C du handoff
`features/copywriting/prompt-code-micro-intro-2026-11-29.md`, canvas
`1795985826-619c`) sont déjà dans `apps/robusta-build`. La partie B ne change
aucun dessin : elle change la version prérendue de la home qui est servie. Les
règles de B.1 à B.4 du handoff sont les exigences de cette story, recopiées sans
ajout. La copie de la feuille `rb-compound.css` à `a349bfce4066` appartient à
`features/article-pages`, pas à cette story.

Décidé par Nicolas (B.1), à ne pas rouvrir : aucun bandeau de cookies, aucun
bouton, aucune phrase sur la home. S'il renonce à tout cookie, la story s'arrête
: le bandeau reste à chaque visite.

Où une décision à la requête peut vivre : le site est prérendu dans
`dist/client` et `netlify.toml` n'a ni fonction, ni règle d'en-tête, ni plugin ;
la documentation dit que Netlify « n'exécute rien ». Rien dans le dépôt ne
décide donc à la requête aujourd'hui. L'hébergement le permet : une edge
function Netlify, versionnée dans ce dépôt, tourne avant le cache et peut lire
les cookies, choisir un fichier et poser `Set-Cookie`. Le code reste dans ce
dépôt, ce que B.3 autorise ; ce n'est pas un blocage. Le choix exact
(déclaration, adresse interne de la version sans bandeau) revient à designman.
Le build prérend alors la home en deux versions par Locale (`en` sans préfixe,
`fr`, `es`), avec et sans bandeau, rien d'autre ne différant. B n'ajoute aucun
script à la page.

## Constantes et cookies

- `3` : nombre de visites avec bandeau. `30 min` (1800 s) : une visite. `6 mois`
  (15552000 s) : durée de `rb_visits`. Chacune écrite à un seul endroit.
- Une visite n'est pas une page vue : au plus une visite est comptée par
  demi-heure.
- Les deux cookies, posés par la réponse HTTP, sans autre attribut :
- `Set-Cookie: rb_visits=N; Path=/; Max-Age=15552000; Secure; HttpOnly; SameSite=Lax`
- `Set-Cookie: rb_seen=1; Path=/; Max-Age=1800; Secure; HttpOnly; SameSite=Lax`
- `rb_visits` compte les visites de 1 à 4 ; 4 veut dire « bandeau éteint » et le
  compteur ne va pas plus loin. `rb_seen` dit qu'une visite est en cours. Ni
  identifiant, ni date, ni heure.
- Requête de la home, par ce qu'elle reçoit :
- `rb_visits` absent ou illisible, `rb_seen` quelconque : avec bandeau,
  `rb_visits=1` et `rb_seen=1`.
- `rb_visits` 1 ou 2, `rb_seen` absent : avec bandeau, `rb_visits` augmenté de 1
  et `rb_seen=1`.
- `rb_visits` 1, 2 ou 3, `rb_seen` présent : avec bandeau, aucun `Set-Cookie`.
- `rb_visits` 3, `rb_seen` absent : sans bandeau, `rb_visits=4` seul.
- `rb_visits` 4, `rb_seen` quelconque : sans bandeau, aucun `Set-Cookie`.

## Critères d'acceptation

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
- AC-HELLOVISITS-5 : Given un cache partagé et un navigateur, When la home est
  demandée deux fois de suite avec `rb_visits=1` puis `rb_visits=2`, Then la
  seconde réponse porte `rb_visits=3` et non `rb_visits=2` ; la clé de cache
  dépend de la version servie et non de l'en-tête `Cookie` entier, `Set-Cookie`
  n'entre jamais dans le cache, le document est redemandé au serveur à chaque
  visite, et une requête conditionnelle avec l'`If-None-Match` de la version
  avec bandeau et `rb_visits=3` reçoit un 200 sans bandeau, pas un 304.
- AC-HELLOVISITS-6 : Given les pages du site, When on demande autre chose que la
  home, Then aucun `Set-Cookie` n'est renvoyé ; seules les requêtes `GET` de la
  home comptent, dans les trois Locales avec un seul compteur ; la page de
  confidentialité de chaque Locale (`/privacy`, `/fr/privacy`, `/es/privacy`) a
  une ligne sur les deux cookies et leur durée, et la home n'a aucune interface
  de consentement.
- AC-HELLOVISITS-7 : Given les cas limites, When ils sont rejoués, Then un robot
  ou un navigateur qui refuse les cookies reçoit toujours la version avec
  bandeau ; six mois après sa dernière écriture `rb_visits` expire et le bandeau
  revient pour trois visites ; les deux versions ont la même adresse canonique
  et l'adresse interne de la version sans bandeau n'est liée nulle part et
  absente du sitemap ; un visiteur arrivé par un lien d'un autre site garde son
  compteur ; ces cookies ne sont écrits dans aucun journal ni comptés dans
  aucune statistique.

## Vérification sur un déploiement draft

Un déploiement par le CLI Netlify est un draft, jamais `--prod` : les `curl`
ci-dessous tournent sur ce draft ou sur le branch deploy, sur la home de chaque
Locale.

- sans cookie : avec bandeau, `rb_visits=1` et `rb_seen=1`.
- `Cookie: rb_visits=1` : avec bandeau, `rb_visits=2` et `rb_seen=1`.
- `Cookie: rb_visits=2` : avec bandeau, `rb_visits=3` et `rb_seen=1`.
- `Cookie: rb_visits=3; rb_seen=1` : avec bandeau, aucun `Set-Cookie`.
- `Cookie: rb_visits=3` : sans bandeau, `rb_visits=4`, sans `rb_seen`.
- `Cookie: rb_visits=4` : sans bandeau, aucun `Set-Cookie`.
- `Cookie: rb_visits=abc` : avec bandeau, `rb_visits=1` et `rb_seen=1`.
- En plus : la 2e et la 3e requête envoyées l'une après l'autre ; la requête
  conditionnelle ci-dessus ; une autre page que la home sans `Set-Cookie`.
- Rendu : ce qui décide à la requête et où est ce code, le résultat des requêtes
  avec les en-têtes `Set-Cookie` et de cache de la home. Après le portage, le
  fil canvas `5904649e-36f3-4a43-9adc-0947692812a5` reçoit « Porté dans le site
  : … » et est résolu.

## Boundaries

### HTTP API of app `robusta-build` — modified

Client code : navigateurs et crawlers, derrière le CDN Netlify.

```
GET /  |  GET /fr  |  GET /es
  Cookie reçu : rb_visits (1 à 4, sinon absent), rb_seen
  200 : la home de la Locale, avec ou sans bandeau, selon la règle ci-dessus
  Set-Cookie : rb_visits et rb_seen selon la règle, jamais mis en cache
  Cache-Control : le navigateur redemande le document à chaque visite
  Aucune autre route ne lit ni n'écrit ces cookies.
```

Le dépôt gagne du code qui s'exécute à la requête ; l'adresse interne de la
version sans bandeau et la déclaration de l'edge function sont à fixer par
designman.

## Questions ouvertes & Gaps

- Gap-HELLOVISITS-1 : le handoff compte les requêtes `GET` de la home, mais le
  site hydrate et un lien vers la home depuis une autre page navigue côté client
  sans requête de document : doit-il compter et choisir la version ?
- Proposition : les liens vers la home des autres pages chargent le document
  depuis le serveur (navigation complète), donc la visite est comptée et la
  version choisie par la règle ; le cookie `HttpOnly` reste illisible par la
  page.
- Rationale : seul le serveur lit `rb_visits` ; sans cela un visiteur à la
  quatrième visite revoit le bandeau en cliquant le logo.
- Rloq: true
- Resolution: lgtm

## Documentation updates

- change la phrase « Netlify serves the build output as files and runs no code
  on a request » dans `apps/robusta-build/README.md` — why: le code à la requête
  existe désormais, avec les deux versions de la home et les deux cookies
- change `apps/robusta-build/robusta-build.archi.md` (HTTP API, « n'exécute rien
  », package `scripts` pour la double prérendu) — why: même raison, et la règle
  de la home entre dans les routes servies
- change le commentaire d'en-tête de `apps/robusta-build/netlify.toml` (« no
  function ») — why: il serait faux
- change la page de confidentialité des trois Locales (`pageCopy`) — why: une
  ligne sur `rb_visits`, `rb_seen` et leur durée ; texte rédigé par Claude Code,
  relu par Nicolas avant le commit (même circuit que FIX-JOINLIST-1)

## Dependencies

- Dep 1 : pages de confidentialité en trois Locales, livrées par
  `features/leavelist` (en place).
