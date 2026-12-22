# Epic : Mesure d'audience anonyme des sites Pyramids

**Dernière mise à jour :** 2026-12-17
**Epic :** web-analytics-epic
**Infix :** WEBANALYTICS
**Version :** MVP

## Epic

En tant qu'éditeur des sites Pyramids, je veux compter avec Umami, auto-hébergé, les intents des visiteurs, d'où ils arrivent, quelles pages ils lisent, sur quoi ils cliquent et combien de temps dure une visite, sans reconnaître personne d'un jour à l'autre, afin de savoir ce qui marche sur chaque page et de comparer une année à la suivante.

Le coût ne doit pas grandir avec le nombre de sites : une seule instance d'Umami sert tous les sites mesurés. Un site de maths ou pour enfants n'est jamais mesuré (BR-PYRAMID-2).

## Contexte & architecture cible

Deux sortes de mesures, à ne pas confondre :

- Les métriques du serveur, un jour dans Grafana : ce qui arrive aux machines, très précis, gardé peu de temps. Hors de cette epic.
- Les intents des visiteurs : ce qu'un visiteur cherche à faire, ouvrir le code sur GitHub, écrire un e-mail, lire la doc de boss. Comptés dans Umami, pour répondre à « plus de visiteurs cliquent-ils sur GitHub que l'an dernier ? ».

Umami 3.5.1 est déjà en service, en prod depuis le 2026-12-07, par la story `stats` de l'infra partagée (`~/code/robusta/infra`, stack `stacks/stats`, contrat dans son `README.md`, § Stats). Ce qu'elle fournit :

- L'adresse `https://stats.robusta.build` (recette : `https://stats.recette.robusta.build`), derrière le Caddy partagé de la machine, `robusta-machine` en prod et `robusta-recette-machine` en recette. Umami y a sa base et son rôle `stats` dans le Postgres de la machine.
- Une instance pour tous les sites, avec un website ID par domaine, créé à la main dans l'admin d'Umami.
- Une seule entrée de collecte, `POST /api/send`, appelée par le relais de chaque site, une edge function Netlify. Le corps porte l'IP tronquée et le navigateur du visiteur, le chemin sans query et l'origine seule du référent, jamais `data`, `id`, `timestamp` ni `x-umami-cache`. Le script d'Umami, `/script.js`, répond 404 (Gap-WEBANALYTICS-11).
- Un job nocturne : il remplace les identifiants de session et de visite par des valeurs aléatoires, écrit les totaux du jour par site (visiteurs, visites, pages vues), gardés sans limite, et supprime les événements de plus de 25 mois.
- Le tableau de bord d'Umami, lu par Nicolas seul ; la vue des sessions y est fermée.
- Une page de confidentialité type en trois langues, avec un bouton d'opposition qui pose le cookie `robusta_stats_optout`.

Deux conséquences sur les chiffres :

- Le détail par page, intent et source se compare sur deux ans. Au-delà, il ne reste que les totaux par site et par jour.
- Umami calcule la durée d'une visite entre son premier et son dernier événement : une visite d'une seule page sans clic compte zéro. Sans `x-umami-cache`, une visite est aussi coupée à chaque heure d'horloge.

```
  site page, Umami script
      │
      │ POST, same origin
      ↓
  relay of the site, Netlify edge function
      │
      │ POST /api/send: truncated IP, event name, no `data`
      ↓
  Caddy, stats.robusta.build ←── dashboard, read by Nicolas
      │
      ↓
  Umami ──→ Postgres of `robusta-machine`, database `stats`
```

Aucune adresse IP conservée, aucun cookie de mesure, aucun profil. L'epic vise l'exemption de consentement de la CNIL (article 82, « mesure d'audience »), donc pas de bandeau ; le README de l'infra note les écarts avec ses recommandations, des comptes exacts et des filtres combinables. Le RGPD reste applicable : l'IP transite par le relais, qui la tronque. Les visiteurs sont informés par la page `/privacy` du site, qui porte le bouton d'opposition.

Les pages `/math/*` sont servies sous `www.robusta.build` mais ce sont des pages de maths : ni script ni relais.

Netlify, vérifié le 2026-11-21 :

- Le Web analytics du plan Free ne montre que le jour courant et la veille.
- Une Netlify Function consomme les 300 crédits mensuels du plan Free, avec un plafond dur, en web requests et en compute. Ces crédits paient déjà le trafic des sites eux-mêmes. Le relais tourne à chaque page vue et à chaque intent : son coût est à vérifier dans site-tracking.

[web-analytics.interfaces.md](web-analytics.interfaces.md) compare les interfaces d'une mesure maison ; ses propositions sont dépassées par les décisions du 2026-12-16.

## Boundaries

```likec4
specification {
  element package
  element external
  tag new
}
model {
  umami-script = external 'Umami script, copy served by the site, in the browser of the visitor'
  stats-relay = package {
    #new
    description 'site-tracking'
  }
  umami = external 'Umami, stats.robusta.build'
  umami-script -> stats-relay 'HTTP'
  stats-relay -> umami 'HTTP'
}
```

- HTTP API of package `stats-relay` in app `robusta-build` — new

Client code : la copie du script d'Umami que sert le site, à la version d'Umami de l'infra, réglée par `data-host-url` sur le relais. Le relais est client de `POST /api/send` d'Umami, API inchangée ; le contrat que documente l'infra ajoute `name`.

```
POST https://www.robusta.build/api/send   body of the Umami script, type `event`
  204   relayed with `name`, without `data`; or not sent: opt-out cookie present
```

Umami injoignable : l'événement est perdu, la page n'en sait rien.

Ce que le site écrit pour nommer un intent, un nom sans propriétés (ni `data-umami-event-*`, ni second argument de `umami.track()`) :

```tsx
<a href={codeHref} data-umami-event="open-code">see the code on GitHub</a>
```

## Fait

- Rien de livré.

## À faire

- site-tracking — Mesurer robusta.build avec Umami : pages vues, intents nommés, relais, confidentialité et opposition — not-ready
  - Le contrat d'envoi est dans `~/code/robusta/infra/README.md`, § Stats, « Add a site » ; le website de robusta.build est à créer dans Umami, en recette puis en prod.
  - Le script à charger dépend de Gap-WEBANALYTICS-11.
  - Ni script ni relais sur `/math/*`.
  - La page `/privacy` existe et ne parle que de la liste d'attente et de deux cookies : y ajouter la mesure et le bouton d'opposition, d'après les pages types de l'infra.
  - Le script d'Umami lit aussi la clé `umami.disabled` du localStorage, ce que la page type ne dit pas.
  - Vérifier le coût du relais en crédits Netlify.

## Décisions structurantes

- 2026-11-21 — Mesure d'audience anonyme seulement : aucune adresse IP conservée, aucun identifiant qui survit à la visite, aucun profil. Pourquoi : le but est le trafic et les clics, pas les personnes ; c'est aussi la condition de l'exemption de consentement. Remplacée en partie le 2026-12-16 par la décision OQ-WEBANALYTICS-10 : l'identifiant de session d'Umami vit un jour, puis devient une valeur aléatoire ; le reste tient.
- 2026-11-21 — Une seule collecte pour tous les sites, le site nommé dans chaque événement. Pourquoi : le coût ne doit pas grandir avec le nombre de sites.
- 2026-11-21 — Le serveur ne stocke que des compteurs par site, jour, page, intent et source ; aucun événement individuel, pas d'event sourcing. Les compteurs sont gardés sans limite de durée. Pourquoi : on veut comparer une année à la suivante, pas rejouer des visites ; des agrégats anonymes ne sont pas des données personnelles. Remplacée le 2026-12-16 par la décision OQ-WEBANALYTICS-10 : Umami stocke chaque événement, 25 mois, et seuls les totaux par site et par jour sont gardés sans limite.
- 2026-11-21 — Le serveur de collecte est un serveur Node.js de l'infra partagée, en conteneur sur `mts-data` à côté de Postgres, comme le sera un jour Grafana ; Grafana mesure les machines, la collecte mesure les intents des visiteurs. Pourquoi : deux besoins distincts, précision forte et rétention courte d'un côté, comptage sur des années de l'autre. Remplacée le 2026-12-16 par la décision OQ-WEBANALYTICS-10 ; la distinction avec Grafana tient.
- 2026-11-21 — Les compteurs vont dans une base séparée du Postgres 16 de `mts-data`, pas dans DynamoDB. Pourquoi : ce serveur tourne et se paie déjà ; DynamoDB coûterait plus. Remplacée le 2026-12-16 par la décision OQ-WEBANALYTICS-10 : la base est celle d'Umami, `stats`, dans le Postgres de `robusta-machine`.
- 2026-11-21 — La base de la collecte est dumpée hors de la machine au moins une fois par jour, quatre fois visées, en partant du principe que le conteneur ou l'EC2 peut disparaître. Pourquoi : le snapshot EBS ne restaure que le volume entier et ne remonte qu'à 24 heures. Tombée le 2026-12-17 avec la décision Gap-WEBANALYTICS-12 : le snapshot quotidien suffit.
- 2026-11-21 — Rétention des backups : un dump toutes les 6 heures gardé 7 jours ; celui de minuit gardé 40 jours ; celui du 1er du mois gardé 25 mois en Glacier Instant Retrieval ; versioning S3 activé. Pourquoi : on perd au plus 6 heures de compteurs, et 40 jours laissent le temps de réagir après une fin de mois chargée ; les mensuels couvrent deux ans d'historique. Tombée le 2026-12-17 avec la décision Gap-WEBANALYTICS-12 : le snapshot quotidien suffit.
- 2026-11-21 — Pas de haute disponibilité : si Postgres ou la machine ne répond pas, la collecte répond une erreur et l'événement est perdu. Pourquoi : une mesure d'audience tolère un trou ; doubler la collecte coûterait plus qu'elle ne rapporte.
- 2026-11-21 — scribe-intel n'est pas restauré ; l'epic n'en reprend que le mot intent, le nom logique de page et la couture de transport. Pourquoi : il ne compilait plus, n'envoyait rien, et son `Identifier` suivait les utilisateurs. Remplacée en partie le 2026-12-16 par la décision OQ-WEBANALYTICS-4 : il n'en reste que le mot intent.

- 2026-11-29 — Le collecteur n'est pas un serveur à part : c'est une route, par exemple `/analytics`, du serveur Node.js qui devient l'API générale de Robusta Build (`api.robusta.build` en prod, `api-recette.robusta.build` en recette). Ce serveur est créé par la story `features/joinlist/joinlist.story.md` (liste d'attente Rooftop, route `/waitlists/rooftop`), hors de cette epic. Pourquoi : un seul serveur à déployer et à payer pour les routes de Robusta Build. Remplace, pour le collecteur, la décision du 2026-11-21 sur un serveur de collecte dédié. Remplacée le 2026-12-16 par la décision OQ-WEBANALYTICS-10 : l'API de Robusta Build ne reçoit pas de route `/analytics`.
- 2026-12-16 — La mesure se décide site par site : rien n'est mesuré sur un site de maths ou pour enfants ; sur les autres, rien n'est interdit a priori. BR-PYRAMID-2 est reformulée en ce sens. Pourquoi : Pyramids contient des sites très différents. Réf : Gap-WEBANALYTICS-1
- 2026-12-16 — Caddy, brique de Robusta Infra, est le seul reverse proxy de la machine, et chaque projet y ajoute son domaine. L'hôte d'Umami est `stats.robusta.build` (recette : `stats.recette.robusta.build`) ; il remplace le `data.robusta.build` des réponses à Gap-WEBANALYTICS-8 et OQ-WEBANALYTICS-10. Pourquoi : un seul processus tient 443, et cet hôte est celui que l'infra a déjà déployé. Réf : Gap-WEBANALYTICS-8
- 2026-12-16 — La durée d'une visite et son nombre de pages sont ceux d'Umami, à sa façon ; pas de mesure maison. Pourquoi : Umami les mesure déjà. Réf : OQ-WEBANALYTICS-3
- 2026-12-16 — Les clics et les intents passent par Umami : pages vues automatiques, attribut `data-umami-event` sur les liens et boutons, `umami.track()` pour le reste. Pourquoi : rien de fait maison, sauf si quelque chose bloque ; le contrat de l'infra pose un obstacle, Gap-WEBANALYTICS-11. Réf : OQ-WEBANALYTICS-4
- 2026-12-16 — Les chiffres se lisent dans le tableau de bord d'Umami, sans app maison ; `stats-dashboard` sort de l'epic. Pourquoi : rien de fait maison, sauf si quelque chose bloque. Réf : OQ-WEBANALYTICS-6
- 2026-12-16 — Le collecteur est Umami, auto-hébergé, déployé par `robusta-infra` avec sa stack, derrière Caddy ; `collector` sort de l'epic. Sa rétention, acceptée par Nicolas le 2026-12-17 : le détail (pages, clics, sources) est effacé après 25 mois, puis seuls les totaux par jour et par site sont gardés sans limite. Pourquoi : rien de fait maison, sauf si quelque chose bloque. Réf : OQ-WEBANALYTICS-10
- 2026-12-16 — Pas de module client `@robusta/pyramids-beacon`, donc plus de nom à choisir ; `beacon-sdk` sort de l'epic. Pourquoi : le script d'Umami en tient lieu (OQ-WEBANALYTICS-4). Réf : OQ-WEBANALYTICS-7
- 2026-12-17 — Chaque site sert une copie du script d'Umami, à la version d'Umami de l'infra, réglée par `data-host-url` pour envoyer ses hits au relais du site ; le `/script.js` de l'infra reste fermé. Le relais transmet le nom de l'événement (`name`) et retire `data`, que le contrat de l'infra interdit : un intent a un nom, sans propriétés (ni `data-umami-event-*`, ni second argument de `umami.track()`). L'infra ajoute `name` au contrat qu'elle documente. Pourquoi : pages vues automatiques, attributs et `umami.track()` marchent comme décidé, sans redéployer Umami ; rouvrir le script de l'infra enverrait les hits droit à Umami, sans le relais qui applique le cookie d'opposition et réduit le chemin et le référent. Réf : Gap-WEBANALYTICS-11
- 2026-12-17 — La base d'Umami n'a pas de dump à part : le snapshot quotidien de la machine, gardé 7 jours, suffit. `analytics-backup` sort de l'epic, et les deux décisions du 2026-11-21 sur les dumps tombent. Pourquoi : une mesure d'audience tolère un trou, et le dump serait du fait maison ; le prix est jusqu'à 24 heures de mesures perdues avec la machine, et aucun retour arrière au-delà de 7 jours. Réf : Gap-WEBANALYTICS-12

## Hors scope

- Les sites de maths et pour enfants, `/math/*` de `www.robusta.build` compris : jamais mesurés.
- Installer et mettre à jour Umami : `robusta-infra`, stack `stacks/stats`.
- Identifier un visiteur, le reconnaître d'un jour à l'autre, le suivre d'un site à l'autre.
- Les métriques des serveurs et Grafana : une autre epic, de l'infra.
- Copie des backups dans une autre région AWS.
- Enregistrement de session, heatmaps, A/B tests.
- Pixels publicitaires, envoi vers Google Analytics ou Segment.
- Brancher dakar : il viendra après robusta.build, avec son propre relais.
- Temps réel : une lecture au jour près suffit.
