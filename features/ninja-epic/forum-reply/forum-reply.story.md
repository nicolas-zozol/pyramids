---
lastUpdate: '2026-12-03'
feature: forum-reply
infix: FORUMREPLY
status: ACTIVE
dependsOn: ninja-skeleton
reintegration: '2026-12-03'
---

# Story : Répondre à un fil de forum

## Story

En tant qu'éditeur de sites de contenu, je veux que Claude lise un fil de forum, me dise si un lien est permis et prépare un brouillon, puis relise ma version publiée, afin de répondre utilement, avec un lien seulement quand les règles du lieu l'autorisent, en publiant moi-même.

## Contexte & objectif

Première planche utile de Ninja : « répondre à un fil » puis « j'ai publié » (canvas Claude Design « Ninja », fictif pour les données). Elle pose la boucle complète sur un forum : lire, décider du lien, rédiger, publier à la main, relire, apprendre de la correction. Reddit (ratio 1/15) et X restent dans leurs stories.

Le serveur est la source de vérité : fiches de site, règles et compteurs par lieu, exemples de style, brouillons, versions publiées. Claude Code écrit le brouillon dans sa session et le dépose en REST ; aucune clé d'API Anthropic côté serveur (OQ-NINJAOUTREACH-2). Nicolas copie le brouillon et publie lui-même, jamais de publication automatique.

Cette story porte la tâche minimale « répondre à un fil » (type `reply`) et la file des tâches ouvertes, que `source-visit` réutilise : il y ajoute sa propre façon de créer des tâches, et lit les messages publiés d'ici.

## Tâche, sites et lieux

- Tâche : Nicolas la crée en collant l'URL d'un fil et en choisissant un site et un lieu. La file est la liste des tâches ouvertes. Passer une tâche enregistre une raison.
- Sites et lieux : un fichier de seed les charge au démarrage (fiche du site, adresse du sitemap, UTM). Pas d'éditeur de sites.
- Lieu : créé à sa première tâche, à partir de la charte lue par Claude. Nicolas corrige dans l'UI les compteurs du compte pour ce lieu (messages déjà postés avant Ninja).

## Règles de lien et apprentissage

- Règles d'un lieu : seuil de messages avant un lien, dofollow constaté à une date, charte. Compteurs du compte pour ce lieu : messages, messages avec lien, dernier message.
- Verdict de lien : calculé par le serveur sur le seuil de messages et les compteurs du compte ; Claude ne dépose que ce qu'il a lu de la charte, et l'UI le montre. Seuil inconnu : « lien interdit », raison « règle du lieu inconnue ».
- Le verdict conseille et alerte, il ne verrouille rien : la version publiée fait foi pour les compteurs.
- Page cible : lue dans le sitemap publié du site à chaque brouillon (délai de 5 secondes, pas de cache), jamais dans son code, avec les UTM du lieu.
- Brouillon v1 : fiche du site et trois exemples de style de la plateforme.
- Exemple de style : appartient à la plateforme, pas au site ; la version publiée par Nicolas, quand il choisit d'en faire un exemple ; réinjectée dans les brouillons suivants de la plateforme.
- Lien compté : toute adresse http ou https de la version publiée, page cible ou non.
- Pourcentage retouché : mots du brouillon non conservés plus mots ajoutés, sur mots du brouillon plus mots ajoutés ; un mot modifié compte un retiré et un ajouté ; arrondi à l'entier. 0 pour un texte identique, 100 sans rien de commun.

## Acceptance Criteria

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

Résultats déposés par Claude Code sur `POST /api/tasks/{id}/results`, trois sortes ; l'UI lit la tâche et dépose ses actions sur `POST /api/actions` (contrat de `ninja-skeleton`). Type de tâche : `reply` ; actions en kebab-case, cohérentes avec `source-visit` : `reply-published` (« j'ai publié ») et le passage avec raison. Les noms de routes sont alignés par designman.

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

Claude in Chrome ne se teste pas par un agent automatique. Testables : le serveur (règles, verdict, sitemap, compteurs, diff, exemples) et l'UI, avec des résultats déposés à la main ou par un faux Claude Code. QA manuelle de Nicolas : lire un vrai fil, ramener le navigateur sur la tâche (⌃O), relire la version publiée sur un vrai forum.

## Documentation updates

- create la section « répondre à un fil » (flux, tâche, seed des sites et lieux, règles de lien, QA manuelle) dans `apps/ninja/README.md` — why: usage et limites des parties navigateur
- change les routes de tâches, de résultats, de lieux et d'exemples de style dans `apps/ninja/ninja.archi.md` — why: contrat HTTP de l'app
- change les termes lieu, règle de lien, exemple de style, version publiée, pourcentage retouché dans `ubiquitous-language.md` — why: vocabulaire de la boucle
- change les règles de lien dans `business-rules.md` — why: un lien seulement quand le lieu l'autorise, règle inconnue = interdit

## Dependencies

- `ninja-skeleton` : l'app, le serveur, Postgres et la boucle d'actions
