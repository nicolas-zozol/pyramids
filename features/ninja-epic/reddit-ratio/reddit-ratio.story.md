---
lastUpdate: '2026-12-03'
feature: reddit-ratio
infix: REDDITRATIO
status: ACTIVE
dependsOn: forum-reply
reintegration: '2026-12-03'
---

# Story : Reddit, ratio 1/15 et pause après modération

## Story

En tant qu'éditeur qui contribue sur Reddit, je veux que Ninja compte mes contributions sans lien par subreddit, n'autorise un lien qu'après 15 d'entre elles, et mette un subreddit en pause quand la modération retire un de mes commentaires, afin de ne jamais ressembler à un compte d'autopromotion.

## Context & goal

`forum-reply` pose le parcours de réponse, les règles de lien par lieu et les compteurs de compte. Reddit y ajoute une règle propre : un lien pour 15 contributions sans lien dans le même subreddit, plus les règles du subreddit (autopromotion, karma minimum, flair). Ici, la règle et ses effets sur le brouillon, les compteurs et la file.

Un commentaire retiré par la modération est un signal fort : le subreddit sort de la file jusqu'à une date. L'en-tête du compte Reddit (âge, karma, contrôle du shadowban) garde Nicolas informé de la santé du compte.

Le prototype (canvas « Ninja », planche Reddit) donne l'interface ; ses données sont fictives. Les actions dans Chrome (lire le karma, le flair, le shadowban hors connexion, repérer un retrait) ne se testent pas par un agent : voir Contrôle manuel.

## Règle du ratio et de la pause

- Le ratio d'un subreddit est le nombre de contributions publiées sans lien depuis le dernier lien posé dans ce subreddit, plafonné à 15. `required: 15` est une constante renvoyée par l'API.
- Une contribution publiée sans lien ajoute 1 ; une publiée avec lien remet le ratio à 0, même sous 15. Le décompte se fait sur la confirmation « j'ai publié » de `forum-reply`, une seule fois par commentaire.
- Le décompte ne compte que les publications confirmées dans Ninja : il sous-estime le réel, ce qui est le sens prudent. Un subreddit jamais visité démarre à 0 sur 15.
- Le lien n'est possible qu'à 15 sur 15 et si les règles du subreddit le permettent (autopromotion non interdite, karma minimum atteint, comparé au karma de commentaires total de l'en-tête). Sous 15, le brouillon est sans lien et la tâche affiche « sans lien aujourd'hui », avec la jauge et le nombre de contributions restantes. Des règles non lues bloquent aussi le lien (« règles non lues »).
- Le verdict de lien est calculé par le serveur. Le subreddit est un lieu de `forum-reply` : son verdict passe par la route des lieux, l'écran Reddit lit le même calcul.
- La pause : Nicolas signale qu'un commentaire a été retiré par la modération. Le subreddit passe en pause jusqu'à une date de reprise, sans nouvelle tâche proposée ; la raison et la date restent visibles dans « En pause ».
- Durée par défaut : 14 jours à compter du retrait, modifiable par Nicolas à la main. Une date de reprise dans le passé est refusée.
- Un second retrait pendant la pause garde la date de reprise la plus lointaine et ajoute la raison la plus récente.
- Les tâches ouvertes d'un subreddit en pause sont masquées, non supprimées : elles reviennent à la reprise, sauf celles que Nicolas a passées entre-temps.
- Un retrait signalé ne change pas le ratio : la contribution a été comptée à sa publication.
- En-tête du compte Reddit : âge du compte, karma (posts, commentaires), dernier contrôle du shadowban. Un shadowban détecté s'affiche en alerte mais ne coupe pas la file : Nicolas décide.

## Acceptance Criteria

- AC-REDDITRATIO-1 : Given un subreddit au ratio 9 sur 15, When Nicolas confirme un commentaire publié sans lien, Then le ratio passe à 10 sur 15 et le brouillon de la tâche suivante dans ce subreddit reste sans lien
- AC-REDDITRATIO-2 : Given un subreddit à 15 sur 15 dont les règles permettent le lien, When Claude prépare un brouillon, Then la tâche annonce « lien possible » et le brouillon peut porter la page cible avec UTM
- AC-REDDITRATIO-3 : Given un commentaire avec lien publié et confirmé, y compris sous 15 sur 15 (ratio 6 par exemple), When les compteurs se mettent à jour, Then le ratio du subreddit repart à 0 sur 15 et les compteurs de compte comptent un message avec lien
- AC-REDDITRATIO-4 : Given un subreddit à 15 sur 15 dont les règles interdisent l'autopromotion, dont le karma minimum n'est pas atteint ou dont les règles n'ont jamais été lues, When la tâche s'affiche, Then elle reste sans lien et nomme chaque règle bloquante
- AC-REDDITRATIO-5 : Given un commentaire retiré par la modération, When Nicolas le signale, Then le subreddit passe en pause jusqu'à la date de reprise, ses tâches ouvertes sortent de la file, rien n'y est reproposé avant cette date, et la raison et la date s'affichent dans « En pause »
- AC-REDDITRATIO-6 : Given un compte Reddit connu, When l'écran Reddit s'affiche, Then l'en-tête montre l'âge du compte, le karma et le dernier contrôle du shadowban ; un contrôle réussi, un contrôle positif et un contrôle absent s'affichent de trois façons distinctes
- AC-REDDITRATIO-7 : Given les cas limites, When ils sont rejoués, Then un ratio déjà à 15 reste à 15 sans lien ; une pause arrivée à sa date de reprise rend le subreddit à la file avec ses tâches encore ouvertes ; une publication sans lien dans un subreddit en pause est comptée mais ne lève pas la pause ; un subreddit jamais visité démarre à 0 sur 15 ; un second retrait garde la date de reprise la plus lointaine ; un retrait signalé laisse le ratio inchangé ; un double « j'ai publié » ou une version publiée introuvable ne bouge pas le ratio ; une date de reprise passée est refusée

## Contrôle manuel

Pour Nicolas, hors de portée d'un agent automatisé : dans Claude in Chrome, Claude lit le karma et l'âge du compte, le flair et les règles d'un subreddit, contrôle le shadowban hors connexion, et repère un commentaire retiré. Le serveur et l'interface (ratio, pause, en-tête, effets sur la file et le brouillon) se testent sans navigateur piloté.

## Boundaries

```
  ui ──(HTTP)──→ server ──→ Postgres
  Claude Code ──(HTTP)──→ server [modified: reddit-ratio]
  forum-reply : « published » ──→ reddit-ratio : ratio
```

### HTTP API of app `ninja` — modified

Routes ajoutées à celles de `forum-reply`, mêmes règles d'auth. Aucune API Reddit n'est appelée par le serveur.

- `GET /api/places/{id}` (`forum-reply`) : pour un subreddit, le verdict de lien applique la règle 1/15 ; c'est la seule porte du verdict
- `GET /api/reddit/account` : en-tête du compte, `{ ageDays, karma: { posts, comments }, shadowban: { checkedAt, visibleLoggedOut } | null }` ; `null` (absent) se distingue d'un contrôle positif
- `POST /api/reddit/account` : Claude Code dépose l'âge, le karma et le résultat du contrôle shadowban
- `GET /api/reddit/subreddits` : liste de l'écran Reddit, ratio `{ count, required: 15 }`, règles, pause `{ reason, until } | null` par subreddit, lue sur le même calcul que le verdict
- `POST /api/actions` : nouveau type `moderation-removal` (subreddit, date du retrait, raison libre, date de reprise facultative, 14 jours par défaut) qui déclenche la pause ; le type `published` de `forum-reply` met à jour le ratio

## Documentation updates

- change la règle du ratio 1/15 et de la pause dans `apps/ninja/ninja.archi.md` — why: règle propre à Reddit, absente des règles de lien des forums
- create la règle métier du ratio Reddit dans `business-rules.md` — why: règle durable à numéroter
- change les routes Reddit dans `apps/ninja/README.md` — why: contrat HTTP pour Claude Code

## Dependencies

- Dep 1: `forum-reply` (SUBMITTED) : confirmation de publication, compteurs de compte, règles de lien par lieu, tâches
