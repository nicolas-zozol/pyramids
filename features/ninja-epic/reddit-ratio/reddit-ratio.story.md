---
lastUpdate: '2026-12-03'
feature: reddit-ratio
infix: REDDITRATIO
status: ACTIVE
dependsOn: forum-reply
---

# Story : Reddit, ratio 1/15 et pause après modération

## Story

En tant qu'éditeur qui contribue sur Reddit, je veux que Ninja compte mes contributions sans lien par subreddit, n'autorise un lien qu'après 15 d'entre elles, et mette un subreddit en pause quand la modération retire un de mes commentaires, afin de ne jamais ressembler à un compte d'autopromotion.

## Context & goal

`forum-reply` pose le parcours de réponse, les règles de lien par lieu et les compteurs de compte. Reddit y ajoute une règle propre : un lien pour 15 contributions sans lien dans le même subreddit, plus les règles du subreddit (autopromotion, karma minimum, flair). Ici, la règle et ses effets sur le brouillon, les compteurs et la file.

Un commentaire retiré par la modération est un signal fort : le subreddit sort de la file jusqu'à une date. L'en-tête du compte Reddit (âge, karma, contrôle du shadowban) garde Nicolas informé de la santé du compte.

Le prototype (canvas « Ninja », planche Reddit) donne l'interface ; ses données sont fictives. Les actions dans Chrome (lire le karma, le flair, le shadowban hors connexion, repérer un retrait) ne se testent pas par un agent : voir Contrôle manuel.

## Règle du ratio et de la pause

- Le ratio d'un subreddit est le nombre de contributions publiées sans lien depuis le dernier lien posé dans ce subreddit, plafonné à 15.
- Une contribution publiée sans lien ajoute 1 ; une publiée avec lien remet le ratio à 0. Le décompte se fait sur la confirmation « j'ai publié » de `forum-reply`.
- Le lien n'est possible qu'à 15 sur 15 et si les règles du subreddit le permettent (autopromotion non interdite, karma minimum atteint). Sous 15, le brouillon est sans lien et la tâche affiche « sans lien aujourd'hui », avec la jauge du ratio et le nombre de contributions restantes.
- La pause : Nicolas signale qu'un commentaire a été retiré par la modération. Le subreddit passe en pause jusqu'à une date de reprise, sans nouvelle tâche proposée ; la raison et la date restent visibles dans « En pause ».
- En-tête du compte Reddit : âge du compte, karma (posts, commentaires), dernier contrôle du shadowban avec son résultat.

## Acceptance Criteria

- AC-REDDITRATIO-1 : Given un subreddit au ratio 9 sur 15, When Nicolas confirme un commentaire publié sans lien, Then le ratio passe à 10 sur 15 et le brouillon de la tâche suivante dans ce subreddit reste sans lien
- AC-REDDITRATIO-2 : Given un subreddit à 15 sur 15 dont les règles permettent le lien, When Claude prépare un brouillon, Then la tâche annonce « lien possible » et le brouillon peut porter la page cible avec UTM
- AC-REDDITRATIO-3 : Given un commentaire avec lien publié et confirmé, When les compteurs se mettent à jour, Then le ratio du subreddit repart à 0 sur 15 et les compteurs de compte comptent un message avec lien
- AC-REDDITRATIO-4 : Given un subreddit à 15 sur 15 dont les règles interdisent l'autopromotion ou dont le karma minimum n'est pas atteint, When la tâche s'affiche, Then elle reste sans lien et la règle bloquante est nommée
- AC-REDDITRATIO-5 : Given un commentaire retiré par la modération, When Nicolas le signale, Then le subreddit passe en pause jusqu'à la date de reprise, ses tâches ouvertes sortent de la file, rien n'y est reproposé avant cette date, et la raison et la date s'affichent dans « En pause »
- AC-REDDITRATIO-6 : Given un compte Reddit connu, When l'écran Reddit s'affiche, Then l'en-tête montre l'âge du compte, le karma et le dernier contrôle du shadowban avec son résultat ; un contrôle absent ou positif se distingue d'un contrôle réussi
- AC-REDDITRATIO-7 : Given les cas limites, When ils sont rejoués, Then un ratio déjà à 15 reste à 15 sans lien ; une pause arrivée à sa date de reprise rend le subreddit à la file ; une publication sans lien dans un subreddit en pause est comptée mais ne lève pas la pause ; un subreddit jamais visité démarre à 0 sur 15

## Contrôle manuel

Pour Nicolas, hors de portée d'un agent automatisé : dans Claude in Chrome, Claude lit le karma et l'âge du compte, le flair et les règles d'un subreddit, contrôle le shadowban hors connexion, et repère un commentaire retiré. Le serveur et l'interface (ratio, pause, en-tête, effets sur la file et le brouillon) se testent sans navigateur piloté.

## Boundaries

```
  ui ──(HTTP)──→ server ──→ Postgres
  Claude Code ──(HTTP)──→ server [modified: reddit-ratio]
```

### HTTP API of app `ninja` — modified

Routes ajoutées à celles de `forum-reply`, mêmes règles d'auth.

- `GET /api/reddit/account` : en-tête du compte, `{ ageDays, karma: { posts, comments }, shadowban: { checkedAt, visibleLoggedOut } | null }`
- `POST /api/reddit/account` : Claude Code dépose l'âge, le karma et le résultat du contrôle shadowban
- `GET /api/reddit/subreddits` : ratio `{ count, required: 15 }`, règles, pause `{ reason, until } | null` par subreddit
- `POST /api/actions` : nouveau type `moderation-removal` (subreddit, date) qui déclenche la pause ; le type `published` de `forum-reply` met à jour le ratio

## Open Questions & Gaps

- OQ-REDDITRATIO-1 : Quelle durée de pause après un retrait de modération ?
- Proposition: 14 jours à compter du retrait, modifiable par Nicolas à la main, comme dans le prototype (retrait le 30 nov., reprise le 14 déc.)
- Rationale: une valeur par défaut simple ; l'epic ne fixe aucune durée
- Rloq: false
- Resolution: lgtm (storyman)

- OQ-REDDITRATIO-2 : Un shadowban détecté coupe-t-il la file Reddit ?
- Proposition: non, l'en-tête l'affiche en alerte et la file continue ; Nicolas décide
- Rationale: un faux positif de contrôle ne doit pas bloquer tout le travail, et le shadowban n'est pas un retrait d'un subreddit
- Rloq: false
- Resolution: lgtm (storyman)

## Documentation updates

- change la règle du ratio 1/15 et de la pause dans `apps/ninja/ninja.archi.md` — why: règle propre à Reddit, absente des règles de lien des forums
- create la règle métier du ratio Reddit dans `business-rules.md` — why: règle durable à numéroter
- change les routes Reddit dans `apps/ninja/README.md` — why: contrat HTTP pour Claude Code

## Dependencies

- Dep 1: `forum-reply` (SUBMITTED) : confirmation de publication, compteurs de compte, règles de lien par lieu, tâches
