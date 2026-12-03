# @robusta/ninja

**Last updated:** 2026-12-03

Serveur d'actions de Ninja : Claude Code attend les actions `open-url` par long-poll, l'UI les dépose, Claude Code y renvoie ses résultats. Fastify 5, stockage en mémoire, écoute sur `127.0.0.1` seulement, sans auth. Design : `features/ninja-epic/action-loop-spike/action-loop-spike.design.md`.

## Commandes

```sh
yarn workspace @robusta/ninja run start        # node src/main.ts
yarn workspace @robusta/ninja run test
yarn workspace @robusta/ninja run check:types
```

Variables : `PORT` (8080 par défaut), `LONG_POLL_TIMEOUT_MS` (25000 par défaut). Une variable refusée arrête le démarrage avec le code 1.

## Routes

- `GET /api/actions?after=<id>` : les actions d'id supérieur à `after`, ou une attente jusqu'à la prochaine publication ; `{"actions":[]}` à l'échéance
- `POST /api/actions` : `{ "type": "open-url", "url": "https://..." }`, répond 201 avec l'action
- `POST /api/tasks/{id}/results` : toute valeur JSON, rattachée à l'action `id`
- `GET /api/tasks/{id}/results` : les résultats, dans l'ordre de dépôt

Les ids repartent de 1 à chaque redémarrage du serveur : après un redémarrage, repartir de `after=0`.

## Boucle de Claude Code

À garder en tâche d'arrière-plan. Elle ne se termine que sur une réponse qui porte une action.

```sh
after=0   # le plus grand id déjà reçu ; 0 après un redémarrage du serveur
while :; do
  body=$(curl -sf "http://127.0.0.1:8080/api/actions?after=$after") || { sleep 1; continue; }
  [ "$body" = '{"actions":[]}' ] || { echo "$body"; break; }
done
```

## Vérification manuelle (AC-ACTIONLOOP-7)

Non automatisée : Claude Code se réveille sur une action déposée, et Chrome ouvre l'URL. Points à noter pendant le test :

- réveil de Claude Code sur l'action, sans écrire dans sa session ;
- autorisation par site demandée par Claude in Chrome, qui rendrait la boucle non surveillée ;
- délai entre le dépôt de l'action et le premier résultat (`createdAt` des deux).

Verdict : à consigner.
