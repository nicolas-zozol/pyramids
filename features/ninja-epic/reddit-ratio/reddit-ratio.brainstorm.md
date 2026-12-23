---
lastUpdate: '2026-12-03'
feature: reddit-ratio
infix: REDDITRATIO
---

# Brainstorm : Reddit, ratio 1/15 et pause après modération

Participants: bsman (autonomous)

> **Note:** Tous les axes sont traités en autonome par bsman. Les décisions portent **Décision (autonome):** pour relecture.

## Challenge des Acceptance Criteria

Verdicts, AC par AC :

- AC-REDDITRATIO-1 : testable (ratio 9 puis 10), langage métier. Suffisant pour le cas sans lien ; le cas « publié avec lien sous 15 » manque (voir proposition 1).
- AC-REDDITRATIO-2 : testable côté serveur. « peut porter » est permissif : le test porte sur le verdict « lien possible », pas sur le texte du brouillon. Le verdict est calculé par le serveur (D3 de `decisions-and-questions.md`, OQ-FORUMREPLY-1 de `features/ninja-epic/forum-reply/forum-reply.story.md`).
- AC-REDDITRATIO-3 : testable, sans ambiguïté.
- AC-REDDITRATIO-4 : testable. « la règle bloquante est nommée » : si plusieurs règles bloquent, toutes sont nommées (proposition 3).
- AC-REDDITRATIO-5 : testable mais dense : cinq effets dans un Then. À découper en tests, pas en AC. Le sort des tâches sorties à la reprise est absent (proposition 5).
- AC-REDDITRATIO-6 : testable ; « absent ou positif se distingue d'un contrôle réussi » doit dire ce que l'UI montre pour un contrôle absent, pas seulement pour un positif. Les trois états sont distincts.
- AC-REDDITRATIO-7 : trop de cas dans un seul AC ; chaque cas est un test. Ils restent en langage métier.

Cas limites métier proposés à storyman, en Given/When/Then :

1. Given un subreddit au ratio 6 sur 15, When Nicolas confirme un commentaire publié avec un lien, Then le ratio repart à 0 et les compteurs comptent un message avec lien (la règle « avec lien remet à 0 » vaut même sous 15).
2. Given un subreddit à 15 sur 15 dont les règles n'ont jamais été lues, When la tâche s'affiche, Then elle reste sans lien et dit « règles non lues ».
3. Given un subreddit à 15 sur 15 avec autopromotion interdite et karma insuffisant, When la tâche s'affiche, Then les deux règles bloquantes sont nommées.
4. Given un subreddit en pause, When Nicolas signale un second retrait, Then la pause garde la date la plus lointaine et la raison la plus récente s'ajoute.
5. Given un subreddit dont la pause arrive à sa date de reprise, When les tâches sorties de la file existent encore, Then elles reviennent dans la file, sauf celles que Nicolas a passées entre-temps.
6. Given un commentaire publié puis retiré par la modération, When Nicolas le signale, Then le ratio ne change pas (la contribution a été comptée à sa publication).
7. Given un double « j'ai publié » sur le même commentaire, When les compteurs se mettent à jour, Then le ratio n'augmente qu'une fois (cohérent avec AC-FORUMREPLY-7).
8. Given une version publiée introuvable, When la confirmation est rejouée, Then le ratio n'a pas bougé (cohérent avec AC-FORUMREPLY-7).
9. Given une date de reprise saisie dans le passé, When Nicolas la valide, Then elle est refusée.

---

## 1. Rôle du produit

Problème : où vit la règle 1/15, dans Ninja, et que n'est-elle pas.

Décision (autonome): une règle de décision de lien, propre à Reddit, dans le serveur de `apps/ninja`, branchée sur la confirmation « j'ai publié » de `forum-reply`. Ce n'est ni un outil de publication ni un suivi de la modération : Nicolas signale les retraits.

Rationale: le serveur est la source de vérité de l'epic ; la règle reste testable sans navigateur.

---

## 2. Public cible

Décision (autonome): Nicolas seul, qui publie lui-même sur Reddit et lit l'en-tête du compte avant de décider.

Rationale: l'epic le pose ; aucun autre persona.

---

## 3. Problème central

Problème : un compte qui poste des liens trop souvent est pris pour de l'autopromotion, et un retrait de modération est un signal que le compte ne doit pas ignorer.

Options considérées:
- Ratio et pause calculés par le serveur — testable, aligné sur forum-reply.
- Ratio jugé par Claude depuis ce qu'il voit — dépend d'une lecture libre du navigateur.

Décision (autonome): le serveur calcule le ratio, le verdict de lien et la pause.

Rationale: même choix que D3 pour les forums.

---

## 4. Proposition de valeur

Décision (autonome): le compte ne dépasse jamais la règle, sans que Nicolas compte à la main : jauge, « sans lien aujourd'hui », pause visible avec raison et date.

Rationale: la valeur est de retirer le décompte de la tête de Nicolas.

---

## 5. Périmètre fonctionnel

Dans le périmètre : ratio par subreddit, verdict de lien, pause après retrait signalé, en-tête du compte.

Hors périmètre :
- Détection automatique d'un retrait par le serveur : Nicolas le signale.
- Coupure de la file Reddit sur un shadowban (OQ-REDDITRATIO-2 de la story).
- Historique Reddit antérieur à Ninja : un subreddit jamais visité démarre à 0 sur 15 (AC-REDDITRATIO-7). Le décompte ne compte que les publications confirmées dans Ninja ; il sous-estime donc le réel, ce qui est le sens prudent.
- Écran de gestion des règles de subreddit et réglage du seuil : 15 est une constante, `required: 15` est renvoyé par l'API pour que l'UI ne le recode pas.

Décision (autonome): ce périmètre.

Rationale: la valeur est la règle et ses effets ; le reste attend un besoin constaté.

---

## 6. Fonctionnalités principales

### Feature : Ratio par subreddit

Capacité : compter les contributions sans lien depuis le dernier lien, plafonné à 15.

Acceptance Criteria : AC-REDDITRATIO-1, AC-REDDITRATIO-3, AC-REDDITRATIO-7 (verdict ci-dessus)
- Proposé à storyman : cas 1, 6, 7, 8.

Approche de test : tests d'intégration du serveur sur une base de test, actions `published` rejouées ; test UI de la jauge.

---

### Feature : Verdict de lien Reddit

Capacité : « lien possible » seulement à 15 sur 15, autopromotion non interdite, karma minimum atteint ; sinon la ou les règles bloquantes sont nommées.

Acceptance Criteria : AC-REDDITRATIO-2, AC-REDDITRATIO-4
- Proposé à storyman : cas 2, 3.

Approche de test : tests unitaires de la fonction de verdict sur les combinaisons de règles ; test UI du texte affiché.

---

### Feature : Pause après retrait de modération

Capacité : une action `moderation-removal` met le subreddit en pause jusqu'à une date, sort ses tâches ouvertes, affiche raison et date dans « En pause », et rend le subreddit à la file à la date de reprise.

Acceptance Criteria : AC-REDDITRATIO-5, partie de AC-REDDITRATIO-7
- Proposé à storyman : cas 4, 5, 6, 9.

Approche de test : tests serveur avec une horloge injectée pour la date de reprise ; test UI de « En pause ».

---

### Feature : En-tête du compte Reddit

Capacité : âge, karma (posts, commentaires), dernier contrôle du shadowban : réussi, positif ou absent, trois états distincts.

Acceptance Criteria : AC-REDDITRATIO-6

Approche de test : tests de l'API (`GET` et `POST /api/reddit/account`) et de l'UI avec des comptes déposés à la main. Lire le karma et contrôler le shadowban hors connexion se fait dans Chrome : QA manuelle de Nicolas.

---

## 7. Cas limites critiques

Les cas sont dans la section « Challenge des Acceptance Criteria » ; ils vont à storyman.

Décision (autonome): le subreddit en pause ne reçoit aucune nouvelle tâche, mais une publication sans lien y reste comptée (AC-REDDITRATIO-7) ; les tâches sorties reviennent à la reprise.

Rationale: la pause protège la file, pas le décompte.

---

## 8. Contraintes non fonctionnelles

Décision (autonome): aucune contrainte propre à cette story. L'auth de l'app (ninja-deploy) couvre les routes Reddit ; aucune donnée de compte Reddit n'est un secret (pas de mot de passe stocké). Le karma minimum se compare au karma de commentaires total de l'en-tête, pas à un karma par subreddit.

Rationale: raccourci assumé : le karma par subreddit demanderait que Claude le lise pour chaque subreddit ; le karma total suffit tant que la règle citée en texte reste lisible dans l'UI.

---

## 9. Dépendances externes

- `forum-reply` : confirmation de publication, compteurs de compte, tâches, règles de lien.
- Reddit, atteint par Claude in Chrome seulement ; aucune API Reddit appelée par le serveur.

Décision (autonome): aucune API Reddit.

Rationale: l'epic exclut tout accès hors du navigateur piloté ; pas de clé OAuth à gérer.

---

## 10. Risques majeurs

- Sous-estimation du ratio : un commentaire publié hors Ninja n'est pas compté ; le ratio paraît plus bas que le réel, donc plus prudent. Aucune parade nécessaire.
- Surestimation par erreur : un « j'ai publié » confirmé sur une version non publiée. Réduit par AC-FORUMREPLY-7 (introuvable : rien n'est compté).
- Retrait non signalé : Nicolas oublie, la file continue. Risque d'adoption, accepté ; l'en-tête et l'état de la file restent visibles.
- Faux positif du contrôle shadowban : l'en-tête alerte sans couper la file (OQ-REDDITRATIO-2).

Décision (autonome): ces risques sont acceptés sans mécanisme de plus.

Rationale: tous échouent du côté prudent, ou dépendent d'un geste de Nicolas qu'on ne peut pas automatiser.

---

## 11. Frontières

Le décompte, le verdict et la pause sont des règles de l'app `ninja`, dans son package `server`. Aucun module nouveau (BR-PYRAMID-12) : seul Reddit consomme cette règle. `apps/ninja` n'existe pas encore (créé par `ninja-skeleton`), les noms ci-dessous sont donc des noms à créer.

```
  ui ──(HTTP)──→ server ──→ Postgres
  Claude Code ──(HTTP)──→ server
  forum-reply : confirmation « published » ──→ reddit-ratio : ratio
```

### HTTP API of app `ninja` — modified: reddit-ratio

- `GET /api/reddit/account` [new] : en-tête du compte ; shadowban absent distinct de positif.
- `POST /api/reddit/account` [new] : Claude Code dépose âge, karma, contrôle.
- `GET /api/reddit/subreddits` [new] : ratio, règles, verdict de lien, pause par subreddit.
- `POST /api/actions` [modified] : nouveau type `moderation-removal`. Le type `published` de `forum-reply` déclenche la mise à jour du ratio ; la route `GET /api/places/{id}` de `forum-reply` reste la porte du verdict de lien d'un lieu, le subreddit y est un lieu (voir Gap-REDDITRATIO-1).

Sens des dépendances : la règle Reddit dépend de l'événement `published` de `forum-reply` ; `forum-reply` ne connaît pas Reddit. Le calcul du verdict de lien est une fonction pure du serveur, appelée par le verdict d'un lieu quand le lieu est un subreddit.

---

## Open Questions & Gaps

### Gaps

### Open Questions

---

## Prochaines étapes

- storyman : intégrer les neuf cas limites proposés, découper AC-REDDITRATIO-5 et -7 en tests, intégrer Gap-REDDITRATIO-1 et -2 et OQ-REDDITRATIO-3 (`rbc:storyman update reddit-ratio avec brainstorm`).
- designman : exigences R- sur le verdict de lien, la pause et les trois états du contrôle shadowban, après le design de `forum-reply`.
