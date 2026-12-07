# Epic : Mesure d'audience anonyme des sites Pyramids

**Dernière mise à jour :** 2026-11-29
**Epic :** web-analytics-epic
**Infix :** WEBANALYTICS
**Version :** MVP

## Epic

En tant qu'éditeur des sites Pyramids, je veux compter les intents des visiteurs, d'où ils arrivent, quelles pages ils lisent, sur quoi ils cliquent et combien de temps dure une visite, sans suivre aucune personne, afin de savoir ce qui marche sur chaque page et de comparer une année à la suivante.

Le coût ne doit pas grandir avec le nombre de sites : une seule collecte sert tous les sites.

## Contexte & architecture cible

Avertissement (2026-11-29) : l'epic date du 2026-11-21 et place la collecte sur l'EC2 `mts-data`. L'infra partagée nomme désormais ses machines `robusta-machine` (prod) et `robusta-recette-machine` (recette), chacune avec son serveur Postgres (`~/code/robusta/infra/README.md`, Conventions). Chaque ligne qui s'appuie sur `mts-data` est à vérifier contre cela : Contexte (paragraphe de l'infra et schéma), API CLI de `analytics-backup`, décisions du 2026-11-21 sur le serveur et sur Postgres, Gap-WEBANALYTICS-8. Rien n'est réécrit à ce jour.

Deux sortes de mesures, à ne pas confondre :

- Les métriques du serveur, un jour dans Grafana : ce qui arrive aux machines, très précis, gardé peu de temps. Hors de cette epic.
- Les intents des visiteurs : ce qu'un visiteur cherche à faire, ouvrir le code sur GitHub, écrire un e-mail, lire la doc de boss. Comptés par jour et gardés des années, pour répondre à « plus de visiteurs cliquent-ils sur GitHub que l'an dernier ? ».

Le serveur ne stocke que des compteurs : par site, par jour, par page, par intent, par source. Aucun événement individuel n'est écrit, et ce n'est pas de l'event sourcing : un événement reçu incrémente ses compteurs puis disparaît. Les compteurs sont anonymes par construction, donc gardés sans limite de durée.

Le besoin ressemble à Segment en très petit : une page vue, un clic, une fin de visite. Pas d'identité, pas d'adresse IP conservée, pas de cookie, pas de profil. Tant que la mesure sert uniquement l'audience du site et reste anonyme, la CNIL dispense du bandeau de consentement (article 82, exemption « mesure d'audience »). Le RGPD reste applicable : l'adresse IP transite par la collecte, elle n'est ni lue ni écrite. Les visiteurs sont informés par une ligne en pied de page.

Netlify, vérifié le 2026-11-21 :

- Le Web analytics du plan Free ne montre que le jour courant et la veille.
- Une Netlify Function consomme les 300 crédits mensuels du plan Free, avec un plafond dur, en web requests et en compute. Ces crédits paient déjà le trafic des sites eux-mêmes.

La collecte est un serveur Node.js, et fait partie de l'infra partagée de Robusta (`~/code/robusta/infra`), dont la convention est une seule machine : l'EC2 `mts-data`, en `eu-west-3`, où un projet ajoute son service sans jamais ajouter d'instance. Cette machine fait déjà tourner Postgres 16 par Docker Compose, sur un volume EBS dont DLM prend un snapshot par jour à 02:00, sept gardés. Les compteurs vont dans une base séparée de ce serveur Postgres, avec son propre rôle.

```
  site page ──POST /e (sendBeacon)──→ HTTPS entry of mts-data
  dashboard ──GET /stats + token────→        │
                                             ↓
                              Node.js `collector`       mts-data:
                                             │          one EC2,
                                             ↓          eu-west-3
                              Postgres 16, own database
                                             │
                                             │ pg_dump, every 6 h
                                             ↓
                              S3 bucket, versioned      off the machine
```

On part du principe que le conteneur Postgres ou l'EC2 peut disparaître. Le snapshot EBS quotidien ne suffit pas : il ne restaure que le volume entier, InfluxDB et les bases des autres projets avec, et ne remonte qu'à 24 heures. La base de la collecte a donc son propre dump logique, poussé hors de la machine dans un bucket S3 de la stack du projet dans `robusta-infra`. Le rôle de la machine peut y écrire, pas y supprimer : une machine compromise n'efface pas ses backups.

Héritage de scribe-intel, supprimé le 2026-11-06 et relisible au parent de d4ddbb3 :

- On reprend l'idée du `Locator` : une page porte un nom logique, ici l'`id` de la section cliquée, déjà présent sur chaque section du design system.
- On reprend le mot intent : l'intention d'un visiteur, nommée, ici comptée.
- On reprend la couture `IntentSender` : le transport est une seule fonction, remplaçable en test.
- On laisse OpenTelemetry, l'arbre d'intents avec ses cycles de vie (start, end, fail), l'`Identifier` qui gardait un identifiant d'utilisateur, et la stack Loki, Tempo, Prometheus : trop lourd, et l'`Identifier` contredit le but même de l'epic.

Les interfaces possibles côté site, la session et sa durée sans traçage sont comparées dans [web-analytics.interfaces.md](web-analytics.interfaces.md).

## Stories de l'epic

- collector — recevoir les événements de tous les sites et incrémenter leurs compteurs du jour dans Postgres (à faire).
- analytics-backup — dumper cette base hors de la machine plusieurs fois par jour, et savoir la restaurer sur une machine neuve (à faire).
- beacon-sdk — le module client : pages vues, clics, fin de visite, envoyés sans rien stocker dans le navigateur (à faire).
- site-tracking — brancher robusta.build sur le module client et informer les visiteurs (à faire).
- stats-dashboard — lire les chiffres d'un site : trafic, entrées, sources, intents, durée des visites, une année face à la précédente (à faire).

## Boundaries

```
  Arrow = depends on, from client code to the API it uses.
  A library arrow never points into an app; HTTP reaches a running app.

  app `robusta-build`             app `dashboard`
  [modified: site-tracking]       [new: stats-dashboard]
      │                               │
      │ library                       │ HTTP
      ↓                               │
  module `pyramids-beacon`            │
  [new: beacon-sdk]                   │
      │                               │
      │ HTTP                          │
      ↓                               ↓
  app `collector` [new: collector, modified: stats-dashboard]

  infra `analytics-backup` [new: analytics-backup], CLI for the operator
```

### HTTP API of app `collector` — new

Client code : module `pyramids-beacon` (POST), app `dashboard` (GET).

- `POST /e`, corps JSON envoyé en `text/plain` (pas de preflight CORS) : `{ v, site, events }`, sans identifiant de visite. `204` sans corps ni cookie ; `400` corps illisible ; `403` site absent de la liste autorisée ; `503` base indisponible, l'événement est perdu. Aucun événement n'est écrit tel quel : il incrémente ses compteurs.
- `GET /stats?site=<site>&from=<date>&to=<date>`, en-tête `Authorization: Bearer <token>` : `200` et les agrégats du site sur la période ; `401` sans jeton valide.

### library API of module `pyramids-beacon` — new

```ts
type BeaconOptions, TrackProps

interface Beacon {
  /** sends nothing when the browser signals Global Privacy Control */
  start(options: BeaconOptions): void;
  /** a page view; the router adapter calls it on each navigation */
  page(path: string): void;
  /** a named event, for what a click cannot say on its own */
  track(name: string, props?: TrackProps): void;
}
```

Client code, in app `robusta-build` :

```ts
import { createBeacon } from '@robusta/pyramids-beacon';

const beacon = createBeacon();
beacon.start({ site: 'robusta.build', endpoint: COLLECTOR_URL });
router.subscribe('onResolved', ({ toLocation }) =>
  beacon.page(toLocation.pathname),
);
```

### CLI API of infra `analytics-backup` — new

Client code : un timer de la machine `mts-data` pour le dump, l'opérateur pour la restauration.

```
analytics-backup            # every 6 h: pg_dump -Fc of the database to S3
  exit 0  dump written and uploaded
  exit 1  dump or upload failed: the next run retries, the failure is logged

analytics-restore <s3-key> <target-database>
  exit 0  restored, row count of each table printed on stdout
  exit 1  object missing, or the target database is not empty
```

## Fait

- Rien de livré.

## À faire

* Batch B1
    - collector — story à écrire

* Batch B2 — bloqué par collector
    - analytics-backup — story à écrire
    - beacon-sdk — story à écrire

* Batch B3 — bloqué par analytics-backup, beacon-sdk
    - site-tracking — story à écrire

* Batch B4 — bloqué par site-tracking
    - stats-dashboard — story à écrire

collector, beacon-sdk, site-tracking et stats-dashboard ajoutent un workspace ou une dépendance, donc touchent `yarn.lock` : une seule par batch. analytics-backup vit dans `robusta-infra` et sur la machine, et passe avant que robusta.build envoie ses premiers événements. stats-dashboard vient en dernier pour se valider sur les vraies données.

## Décisions structurantes

- 2026-11-21 — Mesure d'audience anonyme seulement : aucune adresse IP conservée, aucun identifiant qui survit à la visite, aucun profil. Pourquoi : le but est le trafic et les clics, pas les personnes ; c'est aussi la condition de l'exemption de consentement.
- 2026-11-21 — Une seule collecte pour tous les sites, le site nommé dans chaque événement. Pourquoi : le coût ne doit pas grandir avec le nombre de sites.
- 2026-11-21 — Le serveur ne stocke que des compteurs par site, jour, page, intent et source ; aucun événement individuel, pas d'event sourcing. Les compteurs sont gardés sans limite de durée. Pourquoi : on veut comparer une année à la suivante, pas rejouer des visites ; des agrégats anonymes ne sont pas des données personnelles.
- 2026-11-21 — Le serveur de collecte est un serveur Node.js de l'infra partagée, en conteneur sur `mts-data` à côté de Postgres, comme le sera un jour Grafana ; Grafana mesure les machines, la collecte mesure les intents des visiteurs. Pourquoi : deux besoins distincts, précision forte et rétention courte d'un côté, comptage sur des années de l'autre.
- 2026-11-21 — Les compteurs vont dans une base séparée du Postgres 16 de `mts-data`, pas dans DynamoDB. Pourquoi : ce serveur tourne et se paie déjà ; DynamoDB coûterait plus.
- 2026-11-21 — La base de la collecte est dumpée hors de la machine au moins une fois par jour, quatre fois visées, en partant du principe que le conteneur ou l'EC2 peut disparaître. Pourquoi : le snapshot EBS ne restaure que le volume entier et ne remonte qu'à 24 heures.
- 2026-11-21 — Rétention des backups : un dump toutes les 6 heures gardé 7 jours ; celui de minuit gardé 40 jours ; celui du 1er du mois gardé 25 mois en Glacier Instant Retrieval ; versioning S3 activé. Pourquoi : on perd au plus 6 heures de compteurs, et 40 jours laissent le temps de réagir après une fin de mois chargée ; les mensuels couvrent deux ans d'historique.
- 2026-11-21 — Pas de haute disponibilité : si Postgres ou la machine ne répond pas, la collecte répond une erreur et l'événement est perdu. Pourquoi : une mesure d'audience tolère un trou ; doubler la collecte coûterait plus qu'elle ne rapporte.
- 2026-11-21 — scribe-intel n'est pas restauré ; l'epic n'en reprend que le mot intent, le nom logique de page et la couture de transport. Pourquoi : il ne compilait plus, n'envoyait rien, et son `Identifier` suivait les utilisateurs.

- 2026-11-29 — Le collecteur n'est pas un serveur à part : c'est une route, par exemple `/analytics`, du serveur Node.js qui devient l'API générale de Robusta Build (`api.robusta.build` en prod, `api-recette.robusta.build` en recette). Ce serveur est créé par la story `features/joinlist/joinlist.story.md` (liste d'attente Rooftop, route `/waitlists/rooftop`), hors de cette epic. Pourquoi : un seul serveur à déployer et à payer pour les routes de Robusta Build. Remplace, pour le collecteur, la décision du 2026-11-21 sur un serveur de collecte dédié.

## Open Questions & Gaps

- Gap-WEBANALYTICS-1: BR-PYRAMID-2 interdit à un site v2 de suivre les intents de ses visiteurs, et cette epic les compte : quelle nouvelle formulation pour BR-PYRAMID-2 ?
- Proposition: « Un site construit sur la base v2 ne compte les intents de ses visiteurs qu'en agrégats anonymes : aucune adresse IP conservée, aucun identifiant qui survit à la visite, aucun événement individuel stocké. »
- Rationale: la règle protégeait les visiteurs ; la nouvelle garde cette protection et autorise le comptage.
- Rloq: true
- Resolution:

- Gap-WEBANALYTICS-8: Les ports 80 et 443 de `mts-data` servent déjà le relais vocal (`relay.robusta.build`), et l'infra ne documente aucun point d'entrée HTTPS partagé : par où la collecte reçoit-elle ses requêtes ?
- Proposition: un reverse proxy unique sur la machine, Caddy, qui route par nom d'hôte `relay.robusta.build` et `collect.robusta.build` et gère les certificats.
- Rationale: un seul processus tient 443 ; Caddy obtient et renouvelle les certificats seul, et chaque projet suivant n'ajoute qu'un nom d'hôte.
- Rloq: true
- Resolution:

- OQ-WEBANALYTICS-3: Comment mesurer la durée d'une visite : calculée dans la mémoire de l'onglet et envoyée une fois, ou reconstituée par le serveur ?
- Proposition: l'onglet garde en mémoire l'heure d'arrivée et le nombre de pages, et envoie une seule fois, en partant, la durée et le nombre de pages ; le serveur incrémente des tranches de durée.
- Rationale: aucun identifiant de visite ne circule, rien n'est écrit dans le navigateur ; le site est une application hydratée, donc une visite qui navigue de page en page reste dans la même mémoire.
- Rloq: true
- Resolution:

- OQ-WEBANALYTICS-4: Comment le site déclare ce qu'il mesure : clics captés automatiquement et nommés par leur section, ou appels `track()` écrits dans les composants ?
- Proposition: captation automatique des liens et boutons, nommés par l'`id` de leur section ; un attribut `data-intent` pour nommer un intent précis, `track()` pour le reste.
- Rationale: zéro code de mesure dans le design system, et les sections portent déjà un `id`.
- Rloq: true
- Resolution:

- OQ-WEBANALYTICS-6: Sous quelle forme lire les chiffres : une petite app web protégée par un jeton, ou une commande en terminal ?
- Proposition: une app web statique sur Netlify, un site par onglet, protégée par un jeton.
- Rationale: les chiffres se lisent mieux en graphiques, et une app statique ne consomme presque aucun crédit Netlify.
- Rloq: true
- Resolution:

- OQ-WEBANALYTICS-10: Où vit le code du serveur de collecte : dans `robusta-infra`, avec la stack qui le déploie, ou dans ce dépôt, à côté du module client ?
- Proposition: dans `robusta-infra`, sous un dossier `services/collector`, avec sa stack.
- Rationale: il sert tous les sites Robusta et pas seulement Pyramids, et c'est de l'infra comme le sera Grafana ; le format des événements reste écrit dans l'API HTTP, que le module client suit.
- Rloq: true
- Resolution:

- OQ-WEBANALYTICS-7: Quel nom pour le module client : `@robusta/pyramids-beacon` ?
- Proposition: `@robusta/pyramids-beacon`.
- Rationale: le préfixe des modules du dépôt, et un beacon est exactement ce qu'il envoie.
- Rloq: false
- Resolution: lgtm (epicman)

## Hors scope

- Identifier un visiteur, le reconnaître d'une visite à l'autre, le suivre d'un site à l'autre.
- Les métriques des serveurs et Grafana : une autre epic, de l'infra.
- Copie des backups dans une autre région AWS.
- Enregistrement de session, heatmaps, A/B tests.
- Pixels publicitaires, envoi vers Google Analytics ou Segment.
- Brancher dakar : il viendra après robusta.build, avec un adaptateur Next.js.
- Temps réel : les chiffres se lisent au jour près.
