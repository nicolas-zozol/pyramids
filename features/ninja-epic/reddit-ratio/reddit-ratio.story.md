---
lastUpdate: '2026-12-04'
feature: reddit-ratio
infix: REDDITRATIO
status: SUBMITTED
statusDate: '2026-12-04'
commit: '0217540'
dependsOn: forum-reply
reintegration: '2026-12-03'
---

# Story : Reddit, ratio 1/15 et pause après modération

## Story

En tant qu'éditeur qui contribue sur Reddit, je veux que Ninja compte mes contributions sans lien par subreddit, n'autorise un lien qu'après 15 d'entre elles, et mette un subreddit en pause quand la modération retire un de mes commentaires, afin de ne jamais ressembler à un compte d'autopromotion.

## Context & goal

Reddit ajoute aux règles de lien de `forum-reply` un lien pour 15 contributions sans lien dans le même subreddit, plus les règles du subreddit (autopromotion, karma minimum). Un commentaire retiré par la modération met le subreddit en pause jusqu'à une date, et l'en-tête du compte (âge, karma, shadowban) informe Nicolas de la santé du compte. Le ratio et la pause sont dérivés à la lecture, jamais stockés.

## Delivered

### Requirements

- R-REDDITRATIO-01 : Le ratio d'un lieu `reddit` est le nombre de `PlacePublication` sans lien après la dernière avec lien, plafonné à 15 ; calculé à chaque lecture depuis `PublicationLog`, jamais stocké ni corrigé à la main. Un subreddit sans publication est à 0.
- R-REDDITRATIO-02 : Une publication avec lien (une adresse http ou https dans la dernière version trouvée, règle de `forum-reply`) remet le ratio à 0, quel que soit son niveau.
- R-REDDITRATIO-03 : Une tâche compte au plus une publication : une version introuvable n'en donne aucune, une version reconfirmée remplace celle de la tâche à sa place dans l'ordre, et le ratio se recalcule sur elle.
- R-REDDITRATIO-04 : Un retrait signalé ne change pas le ratio ; une publication pendant une pause est comptée.
- R-REDDITRATIO-05 : `required` vaut 15, constante du serveur renvoyée par l'API ; l'UI ne la recode pas.
- R-REDDITRATIO-21 : Sur un lieu `reddit`, la règle du seuil de messages de `forum-reply` ne s'applique pas ; `allowed` est vrai si et seulement si `blocks` est vide, et `reason` est le premier de `blocks`.
- R-REDDITRATIO-22 : `blocks` contient, dans cet ordre : `ratio-below-required`, `rules-unread`, `self-promotion-forbidden`, `karma-below-minimum`, `karma-unknown` (une règle inconnue n'étant pas une permission).
- R-REDDITRATIO-23 : Libellés des `blocks` dans l'UI : « sans lien aujourd'hui », « règles non lues », « autopromotion interdite », « karma minimum non atteint », « karma du compte inconnu ».
- R-REDDITRATIO-24 : `GET /api/places/{id}`, la vue de tâche et `GET /api/reddit/subreddits` rendent le verdict de `PlaceBook.view`, donc de la même `VerdictRule` : un seul calcul.
- R-REDDITRATIO-25 : `brokeVerdict` (`forum-reply`) se calcule sur un lieu `reddit` avec le verdict d'avant la publication : un lien publié sous 15 sur 15 l'enfreint.
- R-REDDITRATIO-26 : Une clé de lieu inconnue que `threadKey` normalise en `reddit.com/r/<nom>` crée un lieu `reddit` sans règle ; l'UI l'affiche `r/<nom>` ; le lien final porte `utm_medium=reddit` et `utm_source=reddit.com/r/<nom>`.
- R-REDDITRATIO-41 : `moderation-removal` n'est accepté que sur un lieu `reddit`, avec une date de retrait au plus aujourd'hui et une raison non vide.
- R-REDDITRATIO-42 : La date de reprise vaut par défaut la date du retrait plus 14 jours ; une date de reprise avant aujourd'hui est refusée, qu'elle soit saisie ou calculée.
- R-REDDITRATIO-43 : Un lieu est en pause au jour J si un de ses retraits a une date de reprise après J. `Pause.until` est la plus lointaine de ces dates ; `reason` et `removedOn` sont ceux du retrait le plus récent.
- R-REDDITRATIO-44 : La file exclut les tâches ouvertes d'un lieu en pause ; elles y reviennent le jour de la reprise. Passer une tâche reste possible pendant la pause, et une tâche passée ne revient pas.
- R-REDDITRATIO-45 : `POST /api/tasks` sur un lieu en pause répond 409 avec la date de reprise.
- R-REDDITRATIO-61 : Un seul compte Reddit. `POST /api/reddit/account` valide `username`, `ageDays` et karma ; il remplace nom, âge et karma, et un `shadowban` absent garde le contrôle précédent.
- R-REDDITRATIO-62 : Trois états du contrôle shadowban : `null` jamais contrôlé, `visibleLoggedOut: true` réussi, `false` détecté. Un shadowban détecté ne change ni la file ni le verdict.
- R-REDDITRATIO-63 : Le dépôt de l'en-tête suit une routine du README de Claude Code, sans type d'action nouveau : première tâche Reddit du jour, lecture de l'âge et du karma, contrôle du shadowban quand le dernier date de plus de 7 jours.
- R-REDDITRATIO-81 : L'en-tête de l'onglet Reddit reprend le prototype : âge, karma, trois états du shadowban, compte inconnu (404) signalé.
- R-REDDITRATIO-82 : La tâche d'un subreddit montre la jauge de `required` segments, le texte du prototype, l'étiquette « lien possible », « sans lien aujourd'hui » ou « sans lien », et une ligne par élément de `blocks`.
- R-REDDITRATIO-83 : La section « En pause » liste chaque subreddit en pause : `r/<nom>`, raison, « reprise possible le <date> ».
- R-REDDITRATIO-84 : Sous « En pause », un bouton « signaler un retrait » ouvre un formulaire (subreddit, date du retrait, raison, date de reprise préremplie à 14 jours) qui poste `moderation-removal` ; une erreur 400 s'affiche sur le champ en cause.

### Acceptance Criteria

- AC-REDDITRATIO-1 : Given un subreddit au ratio 9 sur 15, When Nicolas confirme un commentaire publié sans lien, Then le ratio passe à 10 sur 15 et le brouillon de la tâche suivante dans ce subreddit reste sans lien
- AC-REDDITRATIO-2 : Given un subreddit à 15 sur 15 dont les règles permettent le lien, When Claude prépare un brouillon, Then la tâche annonce « lien possible » et le brouillon peut porter la page cible avec UTM
- AC-REDDITRATIO-3 : Given un commentaire avec lien publié et confirmé, y compris sous 15 sur 15 (ratio 6 par exemple), When les compteurs se mettent à jour, Then le ratio du subreddit repart à 0 sur 15 et les compteurs de compte comptent un message avec lien
- AC-REDDITRATIO-4 : Given un subreddit à 15 sur 15 dont les règles interdisent l'autopromotion, dont le karma minimum n'est pas atteint ou dont les règles n'ont jamais été lues, When la tâche s'affiche, Then elle reste sans lien et nomme chaque règle bloquante
- AC-REDDITRATIO-5 : Given un commentaire retiré par la modération, When Nicolas le signale, Then le subreddit passe en pause jusqu'à la date de reprise, ses tâches ouvertes sortent de la file, rien n'y est reproposé avant cette date, et la raison et la date s'affichent dans « En pause »
- AC-REDDITRATIO-6 : Given un compte Reddit connu, When l'écran Reddit s'affiche, Then l'en-tête montre l'âge du compte, le karma et le dernier contrôle du shadowban ; un contrôle réussi, un contrôle positif et un contrôle absent s'affichent de trois façons distinctes
- AC-REDDITRATIO-7 : Given les cas limites, When ils sont rejoués, Then un ratio déjà à 15 reste à 15 sans lien ; une pause arrivée à sa date de reprise rend le subreddit à la file avec ses tâches encore ouvertes ; une publication sans lien dans un subreddit en pause est comptée mais ne lève pas la pause ; un subreddit jamais visité démarre à 0 sur 15 ; un second retrait garde la date de reprise la plus lointaine ; un retrait signalé laisse le ratio inchangé ; un double « j'ai publié » ou une version publiée introuvable ne bouge pas le ratio ; une date de reprise passée est refusée

## Contrôle manuel

Pour Nicolas, hors de portée d'un agent automatisé : dans Claude in Chrome, Claude lit le karma et l'âge du compte, le flair et les règles d'un subreddit, contrôle le shadowban hors connexion, et repère un commentaire retiré ; la correspondance visuelle avec la planche Reddit du canvas. Le serveur et l'interface se testent sans navigateur piloté (486 tests verts sur un Postgres de test).

## Boundaries

```
  ui ──(HTTP)──→ server ──→ Postgres
  Claude Code ──(HTTP)──→ server [modified: reddit-ratio]
  forum-reply : « published » ──→ reddit-ratio : ratio
```

### HTTP API of app `ninja` — modified

Routes ajoutées à celles de `forum-reply`, mêmes règles d'auth. Aucune API Reddit n'est appelée par le serveur.

- `GET /api/places/{id}` (`forum-reply`) : pour un subreddit, le verdict de lien applique la règle 1/15 ; seule porte du verdict
- `GET /api/reddit/account` : en-tête du compte, `{ username, ageDays, karma: { posts, comments }, shadowban: { checkedAt, visibleLoggedOut } | null, updatedAt }` ; 404 `reddit-account-unknown` avant le premier dépôt
- `POST /api/reddit/account` : Claude Code dépose l'âge, le karma et le résultat du contrôle shadowban
- `GET /api/reddit/subreddits` : liste de l'écran Reddit, ratio `{ count, required: 15 }`, règles, pause `{ until, reason, removedOn } | null`, lue sur le même calcul que le verdict
- `POST /api/actions` : type `moderation-removal` (`placeId`, `removedOn`, `reason`, `until` facultatif, 14 jours par défaut) qui déclenche la pause ; le type `published` de `forum-reply` met à jour le ratio

## Decisions

- 2026-12-04 — Le contrat de `moderation-removal` désigne le subreddit par `placeId`, non par son nom. Why: le lieu est l'identifiant de `forum-reply`, et la route le résout par `PlaceBook.view`.

## Documentation updates

- changed la règle du ratio 1/15, de la pause, des routes Reddit, de la routine de Claude Code et du contrôle manuel in `apps/ninja/README.md`
- created BR-NINJA-4, le ratio Reddit et la pause, in `business-rules.md`
- change la règle du ratio 1/15 et de la pause dans `apps/ninja/ninja.archi.md` — why: règle propre à Reddit ; le fichier n'existe pas, docman n'écrit pas d'archi, reste dû

## Dependencies

- Dep 1: `forum-reply` (SUBMITTED) : confirmation de publication, compteurs de compte, règles de lien par lieu, tâches
