# @robusta/ninja

**Last updated:** 2026-12-03

Ninja : un serveur d'actions et une interface. Claude Code attend les actions `open-url` par long-poll, l'interface les dépose, Claude Code y renvoie ses résultats. Un seul manifeste, deux packages :

- `server/` : Fastify 5 sur Postgres 16 ; écoute sur `HOST` (`127.0.0.1` par défaut), sans auth
- `ui/` : Vite et React sur le module `robusta-design-system`, une coquille à trois onglets (`/forums`, `/reddit`, `/x`)

Designs : `features/ninja-epic/action-loop-spike/action-loop-spike.design.md`, `features/ninja-epic/ninja-skeleton/ninja-skeleton.design.md`.

## Commandes

Depuis la racine du dépôt, avec Docker :

```sh
yarn dev:ninja    # module design-system, Postgres local (port 5443), serveur (8081) et Vite
yarn build:ninja  # module design-system, check:types, check:style, ui/dist
```

Depuis l'app (`yarn workspace @robusta/ninja run <script>`) :

- `db:up` : Postgres local (`docker-compose.yml`, projet `ninja`, port 5443, volume `ninja-postgres`) ; `db:down` l'arrête et garde le volume
- `dev` : `db:up`, puis le serveur (`PORT=8081`, `DATABASE_URL` local par défaut) et Vite, qui proxifie `/api` vers 8081
- `start` : `node server/src/main.ts`
- `build` : `check:types`, `check:style`, `vite build ui`
- `check:types`, `check:style` : TypeScript des deux packages ; couleurs, longueurs et props `style` de `ui/src` (BR-PYRAMID-6)
- `test` : vitest, sur la base `ninja_test` du Postgres local ; elle est créée si absente, jamais la base `ninja`

Pour tester sur un autre Postgres : `NINJA_ADMIN_DATABASE_URL=postgres://user@host:port/postgres`, une base d'où `ninja_test` se crée.

## Variables du serveur

- `DATABASE_URL` : obligatoire ; `postgres://ninja:ninja@127.0.0.1:5443/ninja` en local
- `PORT` : 8080 par défaut
- `HOST` : `127.0.0.1` par défaut ; `0.0.0.0` dans l'image
- `LONG_POLL_TIMEOUT_MS` : 25000 par défaut
- `NODE_ENV=production` : le serveur sert `ui/dist`

Une variable refusée arrête le démarrage avec le code 1, sans écrire sa valeur. Le démarrage applique les migrations de `server/migrations`.

## Image

Depuis la racine du dépôt :

```sh
docker build -f apps/ninja/Dockerfile .
docker run -p 127.0.0.1:8080:8080 -e DATABASE_URL=postgres://ninja:ninja@host.docker.internal:5443/ninja <image>
```

`-p 127.0.0.1:8080:8080` garde le port sur la boucle locale de l'hôte : l'auth vient avec `ninja-deploy`.

## Routes

- `GET /api/health` : 200 `{"status":"ok"}`, 503 `{"status":"unavailable"}` quand la base ne répond pas
- `GET /api/actions?after=<id>` : les actions d'id supérieur à `after`, ou une attente jusqu'à la prochaine publication ; `{"actions":[]}` à l'échéance
- `POST /api/actions` : `{ "type": "open-url", "url": "https://..." }`, répond 201 avec l'action
- `POST /api/tasks/{id}/results` : toute valeur JSON sans `\u0000`, rattachée à l'action `id`
- `GET /api/tasks/{id}/results` : les résultats, dans l'ordre de dépôt
- en production, hors `/api` : `/assets/*` en cache immuable, tout autre `GET` rend `index.html`

Les ids survivent à un redémarrage ; sur une base recréée à vide, ils repartent de 1 : relire avec `after=0`.

## Boucle de Claude Code

À garder en tâche d'arrière-plan. Elle ne se termine que sur une réponse qui porte une action.

```sh
after=0   # le plus grand id déjà reçu ; 0 sur une base recréée
while :; do
  body=$(curl -sf "http://127.0.0.1:8080/api/actions?after=$after") || { sleep 1; continue; }
  [ "$body" = '{"actions":[]}' ] || { echo "$body"; break; }
done
```

## Vérification manuelle (AC-NINJASKELETON)

Non automatisée, à faire à la main sur un clone avec Docker :

- `yarn dev:ninja` : Postgres démarre, serveur et interface tournent, la page s'ouvre sur la coquille avec les onglets Forums, Reddit et X (AC-NINJASKELETON-1) ;
- `docker build -f apps/ninja/Dockerfile .`, puis l'image lancée avec `DATABASE_URL` : une seule origine sert l'interface et l'API, les migrations s'appliquent au premier démarrage et pas au second (AC-NINJASKELETON-4) ;
- démon Docker arrêté, `yarn dev:ninja` : le message dit que Postgres n'a pas pu démarrer, et le serveur ne tourne pas sans base (AC-NINJASKELETON-7).

## Vérification manuelle (AC-ACTIONLOOP-7)

Non automatisée : Claude Code se réveille sur une action déposée, et Chrome ouvre l'URL. Points à noter pendant le test :

- réveil de Claude Code sur l'action, sans écrire dans sa session ;
- autorisation par site demandée par Claude in Chrome, qui rendrait la boucle non surveillée ;
- délai entre le dépôt de l'action et le premier résultat (`createdAt` des deux).

Verdict : à consigner.
