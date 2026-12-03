---
lastUpdate: '2026-12-03'
feature: ninja-deploy
infix: NINJADEPLOY
status: ACTIVE
dependsOn: ninja-skeleton
---

# Story : Déployer Ninja sur l'infra Robusta, derrière une authentification

## Story

En tant que Nicolas, seul utilisateur de Ninja, je veux lancer une commande qui déploie `apps/ninja` sur l'infra Robusta, et que seuls moi et le jeton de Claude Code puissions appeler le serveur, afin d'utiliser Ninja hors de mon portable sans exposer mes comptes de forums et de Reddit.

## Contexte & objectif

`apps/api` se déploie par `deploy/deploy.sh` (build, ECR, `aws ssm send-command`, `robusta-proxy-site` derrière Caddy) : Ninja réutilise ce chemin pour son image unique (`ninja-skeleton`). `apps/api` n'a aucune auth, cette partie est nouvelle : Ninja pilote des comptes réels, et son serveur ne doit répondre qu'à Nicolas et à Claude Code.

Décisions : un seul environnement, `prod`, sur la machine `robusta-machine` de `api` ; pas de recette, l'usage local (`yarn dev:ninja`) en tient lieu. Nicolas s'authentifie par un mot de passe unique lu dans l'environnement du serveur, échangé contre un cookie de session `HttpOnly` ; le jeton de Claude Code est un second secret, distinct, en `Authorization: Bearer`. Les deux secrets se changent par un redéploiement.

Le code de la story (scripts, auth, documentation) est écrit par les agents. Le déploiement réel et sa preuve sont des étapes manuelles de Nicolas, nommées à part ci-dessous : aucun run d'agent ne lance `deploy.sh`, n'écrit dans AWS ni n'applique Terraform.

## Étapes manuelles de Nicolas

- Créer le dépôt ECR de Ninja, le paramètre SSM de sa base et ses secrets d'auth, et l'enregistrement DNS (infra et Hover, comme les Dep 1 à 3 de `api-deploy`)
- Lancer `apps/ninja/deploy/deploy.sh prod` depuis `main`, session SSO ouverte
- Faire la preuve : appel sans identifiant refusé, connexion de Nicolas, appel de Claude Code avec son jeton, long-poll de bout en bout

## Acceptance Criteria

- AC-NINJADEPLOY-1 : Given une session AWS SSO ouverte, le dépôt propre sur `main` et un environnement `prod` décrit par son fichier, When Nicolas lance la commande de déploiement, Then l'image du commit, taguée de son sha court, est dans l'ECR de Ninja, la machine la tire et remplace le conteneur `ninja`, les migrations sont appliquées, le site est déposé auprès du proxy avec son domaine, et la commande affiche le tag déployé
- AC-NINJADEPLOY-2 : Given le serveur en production, When une requête arrive sans identifiant valide sur n'importe quelle route, y compris le long-poll `GET /api/actions` et l'UI servie, Then elle reçoit 401 et rien n'est lu ni écrit ; seules `/healthz` (ou équivalent) et la page de connexion répondent sans identifiant
- AC-NINJADEPLOY-3 : Given le jeton d'API de Claude Code, When il l'envoie en `Authorization: Bearer`, Then les routes `/api/*` répondent, mais il ne permet pas d'ouvrir une session de Nicolas
- AC-NINJADEPLOY-4 : Given Nicolas, When il saisit le mot de passe du serveur sur la page de connexion, Then un cookie de session `HttpOnly` est posé, l'UI se charge et ses actions passent ; une session expirée ou un mot de passe erroné ramène à la connexion
- AC-NINJADEPLOY-5 : Given les secrets d'auth, When le serveur démarre en production sans l'un d'eux, Then il refuse de démarrer en nommant la variable absente, jamais sa valeur ; les secrets n'apparaissent ni dans l'image, ni dans un paramètre de `send-command`, ni dans la sortie ; en développement local, l'auth se désactive par un réglage explicite et nommé
- AC-NINJADEPLOY-6 : Given les cas limites, When on les rejoue, Then un environnement inconnu, un arbre modifié, `prod` hors de `main`, une session SSO expirée, un dépôt ECR absent et une machine introuvable arrêtent la commande avec leur cause, avant tout changement de la machine quand c'est possible ; un conteneur qui ne démarre pas fait relancer le tag précédent et afficher ses journaux ; un tag déjà dans l'ECR est redéployé sans build ; un long-poll en cours survit au délai de Caddy ou le client se reconnecte sans perdre d'action

## Boundaries

```
  maintainer, laptop ──(CLI)──→ package deploy of app ninja
                                [new: deploy.sh prod]
  Nicolas, browser ──(HTTP, session)──→ app ninja
  Claude Code ──(HTTP, Bearer token)──→ app ninja
                                [changed: every /api route requires auth]
```

### CLI API of package `deploy` in app `ninja` — new

Même contrat que `apps/api/deploy/deploy.sh` : `deploy.sh prod`, mêmes codes de sortie (0 déployé, 1 étape échouée, 2 usage), stdout le tag déployé.

### HTTP API of app `ninja` — changed

Les routes de l'epic ne changent pas ; elles exigent toutes une authentification en production : session de Nicolas ou jeton d'API de Claude Code. Réponse 401 sinon.

## Documentation updates

- create `README.md` section Deploy in `apps/ninja/README.md` — why: commande, session SSO, secrets d'auth, étapes manuelles
- change `apps/ninja/ninja.archi.md` — why: package `deploy`, auth du serveur, flux Claude Code et Nicolas
- change `root.archi.md` — why: ligne de `apps/ninja`
- change `features/ninja-epic/ninja.epic.md` — why: la Décision d'auth : mot de passe unique et cookie de session, jeton Bearer distinct pour Claude Code

## Dependencies

- Dep 1: `ninja-skeleton` SUBMITTED (Dockerfile, packages `ui` et `server`)
- Dep 2: dépôt ECR, paramètre SSM, secrets et DNS de Ninja, posés à la main par Nicolas ; bloquent la preuve du déploiement, pas le code
