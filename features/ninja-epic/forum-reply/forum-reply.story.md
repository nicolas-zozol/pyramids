---
lastUpdate: '2026-12-03'
feature: forum-reply
infix: FORUMREPLY
status: ACTIVE
dependsOn: ninja-skeleton
---

# Story : Répondre à un fil de forum

## Story

En tant qu'éditeur de sites de contenu, je veux que Claude lise un fil de forum, me dise si un lien est permis et prépare un brouillon, puis relise ma version publiée, afin de répondre utilement, avec un lien seulement quand les règles du lieu l'autorisent, en publiant moi-même.

## Contexte & objectif

Première planche utile de Ninja : « répondre à un fil » puis « j'ai publié » (canvas Claude Design « Ninja », fictif pour les données). Elle pose la boucle complète sur un forum : lire, décider du lien, rédiger, publier à la main, relire, apprendre de la correction. Reddit (ratio 1/15) et X restent dans leurs stories.

Le serveur est la source de vérité : fiches de site, règles et compteurs par lieu, exemples de style, brouillons, versions publiées. Claude Code écrit le brouillon dans sa session et le dépose en REST ; aucune clé d'API Anthropic côté serveur (OQ-NINJAOUTREACH-2). Nicolas copie le brouillon et publie lui-même, jamais de publication automatique.

## Règles de lien et apprentissage

- Règles d'un lieu : seuil de messages avant un lien, dofollow constaté à une date, charte. Compteurs du compte pour ce lieu : messages, messages avec lien, dernier message.
- Verdict de lien : calculé par le serveur sur le seuil de messages et les compteurs du compte ; Claude ne dépose que ce qu'il a lu de la charte, et l'UI le montre.
- Page cible : lue dans le sitemap publié du site, jamais dans son code, avec les UTM du lieu.
- Brouillon v1 : fiche du site et trois exemples de style de la plateforme.
- Exemple de style : la version publiée par Nicolas, quand il choisit d'en faire un exemple ; réinjectée dans les brouillons suivants de la plateforme.

## Acceptance Criteria

- AC-FORUMREPLY-1 : Given une tâche de réponse ouverte sur un fil, When Claude dépose le fil lu, Then l'UI affiche ce que Claude demande, les règles du lieu, les compteurs du compte et le verdict « lien permis » ou « lien interdit, avec la raison »
- AC-FORUMREPLY-2 : Given un lien permis, When le brouillon est préparé, Then il propose une page cible du site tirée de son sitemap, avec les UTM, et l'UI montre la page et le lien final
- AC-FORUMREPLY-3 : Given la fiche du site et des exemples de style de la plateforme, When Claude dépose un brouillon, Then l'UI l'affiche, Nicolas peut le copier, et le brouillon est conservé sur le serveur, rattaché à la tâche
- AC-FORUMREPLY-4 : Given un brouillon copié et publié par Nicolas, When il confirme « j'ai publié », Then Claude relit la version publiée, et l'UI montre le diff avec le brouillon et le pourcentage retouché, part des mots du brouillon modifiés, supprimés ou ajoutés sur le total, par un diff au niveau du mot
- AC-FORUMREPLY-5 : Given une publication confirmée, When la version publiée est relue, Then les compteurs du lieu sont mis à jour : un message de plus, un message avec lien si un lien est présent, la date du dernier message
- AC-FORUMREPLY-6 : Given un diff affiché, When Nicolas garde la version publiée comme exemple de style, Then elle devient un exemple de la plateforme, et les trois exemples utilisés pour le brouillon suivant sont les plus récents
- AC-FORUMREPLY-7 : Given les cas limites, When ils sont rejoués, Then lien interdit : brouillon sans lien et page cible absente ; fil illisible ou supprimé : la tâche le dit et Nicolas peut la passer ; version publiée introuvable : rien n'est compté et la confirmation reste rejouable ; sitemap injoignable : brouillon sans page cible, signalé ; double « j'ai publié » : un seul message compté

## Boundaries

```
  Nicolas ──(UI)──→ ninja server ←──(REST)── Claude Code
                       │  [modified: forum-reply]
                       ├─→ Postgres
                       └──(HTTP: sitemap)──→ sites publiés
```

### HTTP API of app `ninja` — modified

Résultats déposés par Claude Code sur `POST /api/tasks/{id}/results`, trois sortes ; l'UI lit la tâche et dépose l'action « j'ai publié » sur `POST /api/actions` (contrat de `ninja-skeleton`).

```ts
type ThreadRead = { kind: 'thread'; text: string; ask: string; rules?: PlaceRules }
type Draft = { kind: 'draft'; text: string; targetUrl?: string }
type PublishedRead = { kind: 'published'; text: string; found: boolean }

interface PlaceRules {
  linkAfterMessages: number
  dofollowCheckedOn?: string
  charter?: string
}
```

- `GET /api/places/{id}` : règles, compteurs et verdict de lien du lieu, calculés par le serveur ; `rules` de `ThreadRead` ne porte que la lecture de la charte par Claude.
- `GET /api/sites/{id}/style-examples?platform=` : les trois exemples les plus récents.
- `POST /api/style-examples` : fait d'une version publiée un exemple de style.
- Le diff et le pourcentage retouché sont calculés par le serveur, au niveau du mot.

## Parties manuelles

Claude in Chrome ne se teste pas par un agent automatique. Testables : le serveur (règles, verdict, sitemap, compteurs, diff, exemples) et l'UI, avec des résultats déposés à la main ou par un faux Claude Code. QA manuelle de Nicolas : lire un vrai fil, ramener le navigateur sur la tâche (⌃O), relire la version publiée sur un vrai forum.

## Documentation updates

- create la section « répondre à un fil » (flux, règles de lien, QA manuelle) dans `apps/ninja/README.md` — why: usage et limites des parties navigateur
- change les routes de résultats et de lieux dans `apps/ninja/ninja.archi.md` — why: contrat HTTP de l'app
- change les termes lieu, règle de lien, exemple de style, version publiée dans `ubiquitous-language.md` — why: vocabulaire de la boucle
- change les règles de lien dans `business-rules.md` — why: un lien seulement quand le lieu l'autorise

## Dependencies

- `ninja-skeleton` : l'app, le serveur, Postgres et la boucle d'actions
