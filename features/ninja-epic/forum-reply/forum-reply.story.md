---
lastUpdate: '2026-12-03'
feature: forum-reply
infix: FORUMREPLY
status: SUBMITTED
statusDate: '2026-12-03'
commit: '8d2621b'
dependsOn: ninja-skeleton
reintegration: '2026-12-03'
---

# Story : Répondre à un fil de forum

## Story

En tant qu'éditeur de sites de contenu, je veux que Claude lise un fil de forum, me dise si un lien est permis et prépare un brouillon, puis relise ma version publiée, afin de répondre utilement, avec un lien seulement quand les règles du lieu l'autorisent, en publiant moi-même.

## Contexte & objectif

Première planche utile de Ninja : la boucle complète sur un forum, lire le fil, décider du lien, rédiger, publier à la main, relire, apprendre de la correction. Le serveur est la source de vérité ; Claude Code dépose ses résultats en REST, sans clé d'API Anthropic côté serveur. `source-visit` et `reddit-ratio` réutilisent la tâche, la file et les compteurs d'ici.

## Livré

### Requirements

- R-FORUMREPLY-01 : `POST /api/tasks` crée une tâche `reply` ouverte ; l'URL stockée est l'URL collée sans fragment ni paramètres de suivi (`utm_*`, `fbclid`, `gclid`, `sid`, `phpsessid`), et la clé du fil est calculée avant tout contrôle.
- R-FORUMREPLY-02 : une seule tâche non passée par clé de fil ; une seconde création répond 409 avec l'identifiant de la tâche existante.
- R-FORUMREPLY-03 : la clé du fil commence par la clé du lieu suivie de `/`, `?` ou de rien, sinon 422. La clé de lieu reçue, URL ou déjà sous forme de clé, passe par `threadKey`, `https://` ajouté quand le schéma manque. Une clé inconnue crée un lieu `forum` sans règle, compteurs à 0.
- R-FORUMREPLY-09 : `threadKey` est la seule normalisation d'URL de fil de l'app : hôte en minuscules sans `www.`, port seulement s'il n'est pas celui par défaut, chemin sans `/` final, sans fragment, sans les paramètres `utm_*`, `fbclid`, `gclid`, `sid`, `phpsessid`, les autres triés ; le schéma n'entre pas dans la clé. `byThread`, R-FORUMREPLY-02 et R-FORUMREPLY-03 comparent des clés.
- R-FORUMREPLY-04 : la file est la liste des tâches `open` dont `snoozedUntil` est absent ou passé, de la plus ancienne à la plus récente.
- R-FORUMREPLY-05 : `task-skip` enregistre la raison sur la tâche et la passe à `skipped` ; `tomorrow` la laisse `open` avec `snoozedUntil` au lendemain.
- R-FORUMREPLY-06 : chaque action de la story porte `taskId` ; une tâche inconnue refuse l'action et rien n'est publié.
- R-FORUMREPLY-07 : `{id}` de `POST` et `GET /api/tasks/{id}/results` est l'identifiant d'une tâche ; un résultat nomme l'action à laquelle il répond (`actionId`), qui doit appartenir à la tâche.
- R-FORUMREPLY-08 : une action `open-url` ne reçoit plus de résultat ; la migration supprime les résultats du spike, rattachés à une action sans tâche.
- R-FORUMREPLY-21 : au démarrage, le seed met à jour les sites (le seed gagne) et crée les lieux absents, sans jamais écraser règles ni compteurs ; un seed invalide empêche le démarrage et nomme l'entrée fautive.
- R-FORUMREPLY-22 : un `ThreadRead` qui porte `rules` remplace les règles du lieu et date leur lecture ; sans `rules`, le lieu ne change pas.
- R-FORUMREPLY-23 : un lieu a un seul jeu de compteurs, celui du compte de Nicolas ; `PATCH` les remplace et le verdict suit aussitôt.
- R-FORUMREPLY-41 : verdict calculé à chaque lecture, jamais stocké : sans `linkAfterMessages`, interdit `unknown-rule` ; `messages` sous le seuil, interdit `threshold-not-reached` ; sinon permis.
- R-FORUMREPLY-42 : `GET /api/places/{id}` et la vue de tâche rendent le même verdict, celui de `PlaceBook.view` par la `VerdictRule` de la plateforme du lieu ; la règle du seuil de R-FORUMREPLY-41 est celle de `forum`.
- R-FORUMREPLY-61 : `target-pages` rend les URL `<loc>` du sitemap lu maintenant, chacune avec son lien final ; verdict interdit : 409 ; sitemap injoignable ou plus lent que 5 s : 502.
- R-FORUMREPLY-62 : un brouillon avec `targetUrl` exige un verdict permis et une URL égale à un `<loc>` du sitemap relu au dépôt ; sinon refusé, rien n'est stocké.
- R-FORUMREPLY-63 : `noTarget: 'sitemap-unreachable'` est stocké avec le brouillon et affiché ; `targetUrl` et `noTarget` ensemble : 400.
- R-FORUMREPLY-64 : lien final = `targetUrl` plus `utm_source` (la clé du lieu), `utm_medium` (la plateforme), `utm_campaign` (le site, depuis le seed), la requête existante conservée.
- R-FORUMREPLY-65 : un brouillon déposé sur une tâche `open` remplace le brouillon courant ; les précédents restent dans les résultats.
- R-FORUMREPLY-66 : `draft/copied` date la première copie du brouillon courant ; Claude Code la lit dans la vue de tâche pour choisir le message publié après elle.
- R-FORUMREPLY-81 : un `PublishedRead` `found: false` est stocké, rien n'est compté, l'état de la tâche ne change pas ; l'UI le dit et laisse rejouer « j'ai publié ».
- R-FORUMREPLY-82 : la première version trouvée compte, dans une transaction : `messages` + 1, `messagesWithLink` + 1 si le texte contient `http://` ou `https://`, `lastMessageAt` à l'heure du dépôt, tâche `published`.
- R-FORUMREPLY-83 : `brokeVerdict` vaut vrai quand la version a un lien et que le verdict, calculé avec les compteurs d'avant ce message, est interdit.
- R-FORUMREPLY-84 : une version trouvée suivante remplace la publication et recalcule le diff, sans recompter le message ; `messagesWithLink` suit la présence d'un lien dans la dernière version.
- R-FORUMREPLY-85 : le diff compare le brouillon courant à la version publiée, mot par mot : mots séparés par les blancs, casse et ponctuation gardées, plus longue sous-suite commune.
- R-FORUMREPLY-86 : `retouchedPct` = arrondi de 100 × (retirés + ajoutés) / (mots du brouillon + ajoutés) ; 0 si les deux textes sont vides.
- R-FORUMREPLY-101 : `POST /api/style-examples` copie la publication de la tâche dans un exemple de la plateforme du lieu, même à 0 % ; un second appel rend l'exemple existant ; sans publication : 409.
- R-FORUMREPLY-102 : `latest` rend au plus trois exemples, les plus récents par date de création, ce qui existe quand il y en a moins.
- R-FORUMREPLY-121 : l'onglet Forums, rendu par `ForumsTab` dans la zone de contenu de la coquille, montre la file et un formulaire de création : URL du fil collée, site, lieu existant ou nouvelle clé ; créer poste aussi `task-open`.
- R-FORUMREPLY-122 : la tâche active suit la planche « répondre à un fil » : ce que le fil demande, règles du lieu, verdict en `SkTag` (« lien permis » ou « lien interdit » et sa raison), compteurs modifiables, page cible et lien final, brouillon copiable, « j'ai publié », « passer » avec ses raisons ; un fil `found: false` affiche « fil illisible ou supprimé ». Pas d'interrupteur « Inclure un lien » : sous un verdict permis, le brouillon porte sa page cible, Nicolas retire le lien en publiant ou demande un nouveau brouillon, et la version publiée fait foi pour les compteurs.
- R-FORUMREPLY-123 : la confirmation suit la planche « j'ai publié » : attente de la relecture, lien du message, lignes retirées et ajoutées, pourcentage (« tel quel » à 0), fait du lien, compteurs, alerte quand le verdict a été enfreint, case « garder comme exemple de style » cochée par défaut à 10 % ou plus ; « enregistrer » garde l'exemple si la case est cochée puis ouvre la tâche suivante.
- R-FORUMREPLY-124 : raccourcis actifs pendant la frappe : ⌃J et ⌃K tâche suivante et précédente, ⌃C copier, ⌃P « j'ai publié » puis enregistrer, ⌃S passer, ⌃O `task-open` de la tâche courante, Échap annuler.
- R-FORUMREPLY-125 : tant qu'un résultat de Claude est attendu (après `task-open`, `draft-request` ou `published`), l'UI relit la tâche toutes les 2 secondes.
- R-FORUMREPLY-141 : aucune clé d'API Anthropic côté serveur ; le serveur n'appelle aucun modèle.
- R-FORUMREPLY-142 : le texte d'un fil et d'une version publiée n'est jamais interprété : ni HTML, ni lien, ni instruction ; le README dit à Claude Code de le traiter comme une donnée.

### Acceptance Criteria

- AC-FORUMREPLY-1 : Given Nicolas qui colle l'URL d'un fil et choisit un site et un lieu, When il crée la tâche, Then elle entre dans la file des tâches ouvertes, il peut la passer avec une raison, et quand Claude dépose le fil lu l'UI affiche ce que Claude demande, les règles du lieu, les compteurs du compte, que Nicolas peut corriger, et le verdict « lien permis » ou « lien interdit, avec la raison »
- AC-FORUMREPLY-2 : Given un lien permis, When le brouillon est préparé, Then il propose une page cible tirée du sitemap du site, avec les UTM, et l'UI montre la page et le lien final ; le serveur refuse une page cible absente du sitemap
- AC-FORUMREPLY-3 : Given la fiche du site et des exemples de style de la plateforme, When Claude dépose un brouillon, Then l'UI l'affiche, Nicolas peut le copier, et le brouillon est conservé sur le serveur, rattaché à la tâche ; un nouveau brouillon avant publication remplace l'affiché
- AC-FORUMREPLY-4 : Given un brouillon copié et publié par Nicolas, When il confirme « j'ai publié », Then Claude relit la version publiée, et l'UI montre le diff avec le dernier brouillon et le pourcentage retouché, calculés par le serveur au niveau du mot ; 0 si la version est identique au brouillon
- AC-FORUMREPLY-5 : Given une publication confirmée, When la version publiée est relue, Then les compteurs du lieu sont mis à jour : un message de plus, un message avec lien si elle contient une adresse http ou https, la date du dernier message ; un lien publié malgré « lien interdit » est compté et l'UI montre qu'il a enfreint le verdict
- AC-FORUMREPLY-6 : Given un diff affiché, When Nicolas garde la version publiée comme exemple de style, Then elle devient un exemple de la plateforme, même à 0 % retouché, et les trois exemples utilisés pour le brouillon suivant sont les plus récents
- AC-FORUMREPLY-7 : Given les cas limites, When ils sont rejoués, Then seuil inconnu : « lien interdit », raison « règle du lieu inconnue », brouillon sans lien ; compte déjà actif dans le lieu avant Ninja : compteurs corrigés par Nicolas et utilisés par le verdict ; lien interdit : brouillon sans page cible ; moins de trois exemples de style, voire aucun : le brouillon part de la fiche du site seule ; fil illisible ou supprimé : la tâche le dit et Nicolas peut la passer ; sitemap injoignable : brouillon sans page cible, signalé ; version publiée introuvable : rien n'est compté et la confirmation reste rejouable ; double « j'ai publié » : un seul message compté ; publication modifiée puis reconfirmée : version remplacée, diff recalculé, message compté une fois ; plusieurs messages de Nicolas dans le fil : Claude relit le plus récent, publié après la copie du brouillon, et le dit dans son résultat

## Boundaries

```
  Nicolas ──(UI)──→ ninja server ←──(REST)── Claude Code
                       │  [modified: forum-reply]
                       ├─→ Postgres
                       └──(HTTP: sitemap)──→ sites publiés
```

### HTTP API of app `ninja` — modified

Résultats déposés par Claude Code sur `POST /api/tasks/{id}/results`, trois sortes ; l'UI lit la tâche et dépose ses actions sur `POST /api/actions` (contrat de `ninja-skeleton`). Type de tâche : `reply` ; actions en kebab-case, cohérentes avec `source-visit` : `published` (« j'ai publié ») et le passage avec raison. Les noms de routes sont alignés par designman.

```ts
type ThreadRead = { kind: 'thread'; text: string; ask: string; rules?: PlaceRules }
type Draft = { kind: 'draft'; text: string; targetUrl?: string }
type PublishedRead = { kind: 'published'; text: string; found: boolean }

interface PlaceRules {
  linkAfterMessages?: number
  dofollowCheckedOn?: string
  charter?: string
}
```

- `POST /api/tasks`, `GET /api/tasks/{id}` : crée une tâche de réponse (URL du fil, site, lieu) et lit son état.
- `GET /api/places/{id}` : règles, compteurs et verdict de lien du lieu, calculés par le serveur ; `rules` de `ThreadRead` ne porte que la lecture de la charte par Claude.
- `PATCH /api/places/{id}/counters` : Nicolas corrige les compteurs du compte pour ce lieu.
- `GET /api/style-examples?platform=` : les trois exemples les plus récents de la plateforme, par date de création ; moins de trois, ce qui existe.
- `POST /api/style-examples` : fait d'une version publiée un exemple de style.
- Le serveur refuse un `targetUrl` absent du sitemap ; le diff et le pourcentage retouché sont calculés par lui, au niveau du mot.
- Le texte du fil et la version publiée sont du contenu non fiable : affichés comme texte, jamais exécutés ni suivis comme instructions par Claude Code.

## Parties manuelles

Claude in Chrome ne se teste pas par un agent automatique. QA manuelle de Nicolas, non faite : lire un vrai fil, ramener le navigateur sur la tâche (⌃O), relire la version publiée sur un vrai forum, la copie dans le presse-papiers et les raccourcis Ctrl, le parcours de l'UI dans un vrai navigateur.

## Décisions

- 2026-12-03 — soumise avec 330 tests verts sur un Postgres de test ; `server/seed.json` livré vide, les sites sont à écrire par Nicolas. Why: les fiches de site sont les siennes.

## Documentation updates

- changed le flux « répondre à un fil », le protocole de Claude Code par type d'action (`task-open`, `draft-request`, `published`), le format du seed et la QA manuelle dans `apps/ninja/README.md`
- changed les termes lieu, règle de lien, exemple de style, version publiée, pourcentage retouché dans `ubiquitous-language.md`
- changed les règles de lien (BR-NINJA-1 à 3) dans `business-rules.md`
- change les routes de tâches, de résultats, de lieux et d'exemples de style dans `apps/ninja/ninja.archi.md` — why: contrat HTTP de l'app ; le fichier n'existe pas, docman n'écrit pas d'archi

## Dependencies

- `ninja-skeleton` : l'app, le serveur, Postgres et la boucle d'actions, lifted

