---
lastUpdate: '2026-11-29'
feature: joinlist
infix: JOINLIST
status: ACTIVE
reintegration: '2026-11-29'
---

# Story : Rejoindre la liste d'attente de Rooftop depuis la popup, sans bots

## Story

En tant que visiteur de robusta.build, je veux laisser mon adresse dans la popup de la carte Rooftop et voir le merci sans quitter la page, afin d'être prévenu le jour où Rooftop ouvre, et pouvoir quitter la liste. En tant que Robusta Build, je veux que les bots qui remplissent tous les champs d'un formulaire n'entrent pas dans la liste, sans aucune friction pour un vrai visiteur.

## Contexte & objectif

Le bouton `join the waiting list` de la carte Rooftop est aujourd'hui un lien `mailto:`. La popup (planches `Waitlist`, `WaitlistDone`, `WaitlistField` du canvas Claude Design, section C de `features/copywriting/prompt-code-site-2026-11-22-soir.md`) est validée mais n'a ni destination d'envoi ni protection contre les bots.

Le formulaire envoie l'adresse en JavaScript (fetch) à l'API de Robusta Build (`api.robusta.build` en prod, `api-recette.robusta.build` en recette), en CORS : la popup montre le merci ou l'état « adresse fausse » sans changer de page. Du mécanisme du handoff, seuls le POST et la redirection 303 disparaissent : `:target` continue d'ouvrir et de fermer la popup et de passer à l'écran de remerciement ; sur succès, le script remplace le fragment par `#rooftop-waiting-list-done` (`location.replace`). Sans JavaScript, ou avant que la page soit interactive, le formulaire n'envoie rien et l'adresse n'apparaît jamais dans l'URL. L'adresse est stockée dans une base Postgres de Robusta Build, sur le Postgres déjà présent sur chaque machine. Elle est coupée de ses espaces et mise en minuscules avant stockage et comparaison : une adresse, une ligne.

L'adresse de l'API est un réglage de build de `apps/robusta-build`, lu à un seul endroit (`api.robusta.build` par défaut, `api-recette.robusta.build` en recette), jamais écrit en dur dans la popup. En recette, la liste CORS est faite d'origines exactes, sans joker.

L'API est un serveur Node.js unique, créé par cette story avec son CORS, son `Dockerfile` et son `docker-compose.yml` local, dans `apps/api`. L'image est construite et lancée côté machine, par le dépôt d'infrastructure : cette story ne publie rien. Il est celui de tout Robusta Build : le collecteur de `web-analytics-epic` en sera une autre route, par exemple `/analytics`, livrée par cet epic. Le nom de la machine (`mts-data` ou `robusta-machine`) se règle dans cet epic. Les routes limitent la taille du corps de requête. L'API n'envoie aucun email.

La story porte aussi la sortie de la liste : une route de l'API retire une adresse de la liste d'attente de Rooftop. Comment le visiteur l'atteint (lien dans un email, page) se décide plus tard, hors de cette story.

Un champ leurre (honeypot) écarte les bots génériques. La décision est prise côté serveur, jamais en JavaScript côté client. Aucun service tiers, aucun script externe, aucun cookie : ni Akismet, ni captcha, ni modèle de classification.

Textes de la popup : l'anglais du canvas est repris tel quel ; le français et l'espagnol sont écrits par des agents, dans `seopyramids.config.ts`. La ligne entre crochets de l'écran de remerciement sur la confirmation des adresses n'est pas affichée (pas de double opt-in) ; la promesse « one click to leave the list » reste. `[PRIVACY NOTICE]` renvoie à la page de confidentialité (voir plus bas).

Quand l'API est injoignable ou répond 5xx, la popup reste ouverte, l'adresse saisie est gardée, et une ligne de nouvel essai, dans les trois Locales, s'affiche avec le style de l'erreur de champ de la planche. Le canvas n'a pas d'état pour cela : Claude Design est prévenu après coup.

Périmètre : ce dépôt seul. Les enregistrements DNS, la base et le rôle Postgres des machines et le Caddy partagé restent des Dependencies hors dépôt.

## Le champ leurre

- Un champ texte ordinaire, jamais `type="hidden"`, nommé `website` : jamais un nom que le remplissage automatique connaît (`email`, `name`, `phone`, `address`, `company`).
- Masqué en le sortant de l'écran par une classe CSS au nom neutre : ni `display:none`, ni `visibility:hidden`, ni attribut `hidden`, ni style en ligne, rien qui s'appelle `honeypot`. La classe vit dans `apps/robusta-build/src/styles/rb-tech.css`, nouvelle feuille chargée après `rb-compound.css`, qui ne porte que des règles techniques sans effet visible. `rb-compound.css`, copie verbatim du canvas Claude Design, n'est pas édité.
- `autocomplete="off"`, `tabindex="-1"`, `aria-hidden="true"` sur son conteneur, jamais `required`.
- Libellé « Ne remplissez pas ce champ » pour le cas où le CSS ne se charge pas, dans les trois Locales (`en`, `fr`, `es`), dans `seopyramids.config.ts` comme les autres libellés de la popup.
- Serveur : une inscription n'est acceptée que si le champ est présent et vide après `trim`. Champ non vide ou absent de la requête : rien dans la liste, réponse strictement identique à celle d'une inscription réussie (statut et corps). Une soumission rejetée ne touche jamais une inscription existante, même à la même adresse. Chaque rejet est gardé en quarantaine, à part de la liste : date, adresse et contenu du champ leurre. La quarantaine n'est jamais purgée, aucune durée n'est limitée. Aucune adresse dans les journaux.
- Limite : le honeypot arrête les bots qui remplissent tous les champs d'un formulaire. Il n'arrête ni un bot qui cible ce site et sait quel champ laisser vide, ni un navigateur piloté qui ne remplit que le visible, ni un appel direct à l'API qui remplit le champ à l'identique de ce qu'un vrai visiteur laisse. Un champ absent est traité comme un champ rempli : une régression du front est un bug comme un autre, et le test de bout en bout de AC-JOINLIST-1 l'attrape.

## Quitter la liste

- À l'inscription, le serveur crée pour l'abonné un jeton aléatoire impossible à deviner, gardé avec son adresse ; la même adresse inscrite deux fois garde son jeton.
- Le jeton n'est jamais dans la réponse de l'inscription, qui doit rester identique à celle d'un leurre rempli. Comment il parvient au visiteur se décide plus tard.
- La route de sortie prend le jeton et jamais une adresse : connaître l'adresse d'un tiers ne permet pas de le retirer.
- Jeton connu : l'adresse sort de la liste. Jeton inconnu ou déjà utilisé : même réponse, rien n'est retiré.
- Une adresse sortie qui se réinscrit rejoint la liste avec un nouveau jeton ; l'ancien reste inconnu.
- Lacunes connues, hors de cette story et consignées dans un document fix : la page de confidentialité n'existe pas, et le visiteur n'a pas encore de moyen d'atteindre la route de sortie. La popup renvoie vers `/privacy` (`/fr/privacy`, `/es/privacy`), page créée plus tard. D'ici là, `apps/robusta-build/scripts/check-seo.mjs` porte une liste nommée de pages attendues, les trois chemins de confidentialité, chacun cité avec FIX-JOINLIST-1, pour que le lien ne casse pas la build ; la liste s'efface à la création de la page.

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

DELETE /waitlists/rooftop/{token}     // sortie de la liste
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

`rb-tech.css` : une classe hors de l'écran, chargée après `rb-compound.css`, sans effet visible. `seopyramids.config.ts` : textes de la popup, ligne de nouvel essai et libellé du leurre en `en`, `fr`, `es`. L'adresse de l'API est un réglage de build lu à un seul endroit. `waitingListSubject` et le lien `mailto:` de la carte Rooftop disparaissent. `scripts/check-seo.mjs` : liste nommée des trois pages de confidentialité attendues (FIX-JOINLIST-1).

## Documentation updates

- change `apps/robusta-build/README.md` — why: le bouton de la carte Rooftop n'est plus un `mailto:` ; l'adresse de l'API par environnement, Playwright et le test de bout en bout y entrent
- change `apps/robusta-build/robusta-build.archi.md` — why: le formulaire appelle une API HTTP, le package `waitlist` existe, et `rb-tech.css` est une feuille du site
- change `ubiquitous-language.md` — why: waiting list et honeypot (champ leurre), quarantaine et jeton de sortie sont des termes du métier
- change `business-rules.md` — why: la règle « aucun tiers, aucun cookie, décision côté serveur » pour la collecte d'une adresse, et celle du jeton : sortir de la liste ne passe jamais par l'adresse seule
- create `apps/api/README.md` et `apps/api/api.archi.md` — why: nouvelle app, ses routes, son CORS, son `Dockerfile`, son `docker-compose.yml` local et la limite entre ce dépôt et l'infrastructure qui construit et lance l'image

- change `CLAUDE.md` (racine) — why: nouvelle app `apps/api`, ses commandes et sa règle d'import en `.ts`
- change `root.archi.md` — why: `apps/api` entre dans la carte des apps
- change `README.md` (racine) — why: `apps/api` entre dans la liste des apps

## Dependencies

- Dep 1: les enregistrements DNS `api.robusta.build` et `api-recette.robusta.build`, vers les machines qui portent l'app `api` créée par cette story ; CORS sur `https://www.robusta.build` (le site y sert ses pages) et `https://robusta.build` (l'apex, qui ne répond que par un 301), et les origines de prévisualisation Netlify en recette
- Dep 2: une base et un rôle de Robusta Build sur le Postgres de chaque machine, créés par une stack Terraform de `~/code/robusta/infra` ; en local, le `docker-compose.yml` de cette story
- Dep 3: le reverse proxy Caddy partagé de chaque machine, story du dépôt robusta-infra
- Dep 4: la construction et le lancement de l'image de l'app `api` sur les machines, par le dépôt d'infrastructure, à partir du `Dockerfile` de cette story

Stories liées, hors périmètre : page de confidentialité `/privacy`, accès du visiteur à la route de sortie, limite de débit sur l'endpoint, vérification MX du domaine, liste de domaines jetables, double opt-in.
