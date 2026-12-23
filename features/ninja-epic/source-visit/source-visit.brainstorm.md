---
lastUpdate: '2026-12-03'
feature: source-visit
infix: SOURCEVISIT
---

# Brainstorm : Visiter une source, les fils trouvés deviennent des tâches

Participants: bsman (autonomous)

> **Note:** All axes completed autonomously by bsman. Decisions are flagged with **Décision (autonome):** for review.

Sources lues : `source-visit.story.md`, `ninja.epic.md`, `forum-reply.story.md`, `ninja-skeleton.story.md`, `reddit-ratio.story.md`, la planche « visiter une source » du canvas (états de fil : « déjà dans la session », « ajouté à la session », « ignoré » ; issues de visite : « visite faite », « passé », « reporté à demain »). `apps/ninja` n'existe pas encore : aucun nom de code à vérifier, tout ce que l'axe 11 nomme est nouveau, sauf ce que `forum-reply` et `ninja-skeleton` nomment.

---

## Acceptance Criteria challenge

Verdict par AC de la story, puis les cas limites métier proposés à storyman.

- AC-SOURCEVISIT-1 : testable avec une horloge injectable, en langage métier. Insuffisante : source jamais visitée, et visite déjà ouverte (P1, P2).
- AC-SOURCEVISIT-2 : mélange un fait vérifiable (les fils sont déposés avec titre, réponses, âge) et un fait qui ne l'est pas par un test automatique (Claude parcourt les rubriques et lit en entier). Proposition : la partie « dépôt » reste l'AC, la lecture en entier passe dans la QA manuelle, déjà listée par la story.
- AC-SOURCEVISIT-3 : testable, suffisante. Le « sans pouvoir être ajouté deux fois » couvre le double clic.
- AC-SOURCEVISIT-4 : testable. « Pas reproposé » demande une identité de fil : voir OQ-SOURCEVISIT-4.
- AC-SOURCEVISIT-5 : testable. Silencieuse sur les fils ni ajoutés ni ignorés (P4).
- AC-SOURCEVISIT-6 : contradictoire en l'état. Seule « visite faite » date la dernière visite (AC-5), donc une visite passée reste échue ; « pas reproposée avant sa prochaine échéance » n'a pas de date de départ. Voir OQ-SOURCEVISIT-2 et P5.
- AC-SOURCEVISIT-7 : quatre cas dans un seul AC, chacun doit avoir son test ; proposition de les séparer. Le cas « navigateur fermé, forum hors ligne » est testable côté serveur seulement comme « aucun résultat déposé : tâche ouverte, rien daté, rien créé » ; la fermeture réelle du navigateur reste manuelle.

Cas limites proposés à storyman :

- P1 : Given une source jamais visitée, When Nicolas ouvre la file, Then la visite est échue d'emblée, avec « jamais visitée » à la place de la date.
- P2 : Given une visite ouverte et non terminée, When la cadence reste échue le lendemain, Then aucune seconde tâche « visiter une source » n'apparaît pour la même source.
- P3 : Given une cadence de 14 jours, When la visite a lieu, Then les fils de plus de 7 jours ne sont jamais vus (angle mort assumé, OQ-SOURCEVISIT-1).
- P4 : Given une visite avec trois fils repérés dont un ajouté, When Nicolas choisit « visite faite », Then les deux autres ne sont pas ignorés : une visite suivante peut les retrouver s'ils ont moins de 7 jours.
- P5 : Given une visite passée avec la raison « forum en sommeil », When Nicolas ouvre la file avant la prochaine échéance, Then la source n'y est pas ; Given « à reprendre demain », Then elle revient le lendemain avec ses fils déjà décidés conservés.
- P6 : Given un fil ignoré qui reçoit de nouvelles réponses, When une visite suivante le retrouve, Then il reste ignoré.
- P7 : Given Claude Code qui rejoue le dépôt du résultat d'une visite, When les mêmes fils arrivent une seconde fois, Then ils ne sont pas dupliqués (extension du « trouvé deux fois » de AC-7 au dépôt rejoué).
- P8 : Given un fil ajouté dont la tâche de réponse est ensuite passée avec une raison autre que « à reprendre demain », When une visite suivante le retrouve, Then il n'est pas reproposé.
- P9 : Given Nicolas qui choisit « visite faite » avant que Claude n'ait rien déposé, Then la visite se date comme une visite sans fil (il a pu visiter à la main).

---

## 1. Product Role

Problem : produire les tâches « répondre à un fil » que `forum-reply` consomme, au lieu que Nicolas cherche les fils lui-même.

Ce que c'est : un planificateur de visites par source, plus une liste de fils candidats que Nicolas trie. Ce que ce n'est pas : un crawler automatique (c'est Claude Code dans Chrome qui lit), un écran d'administration des sources, ni la visite des subreddits (`reddit-ratio`) ou de X (`x-queue`).

**Décision (autonome):** la story reste le moteur de découverte de `forum-reply`, rien de plus.

**Rationale:** une seule valeur, trouver les fils ; tout le reste est déjà dans les stories voisines.

---

## 2. Target Audience

Nicolas seul, éditeur de plusieurs sites, qui suit quelques forums. Pas de multi-utilisateur, pas de rôle.

**Décision (autonome):** un seul utilisateur, aucune notion de compte dans la story.

**Rationale:** l'epic le fixe ; l'auth relève de `ninja-deploy`.

---

## 3. Core Problem

Problem : chercher à la main, forum par forum, les fils récents où répondre coûte du temps et se fait de façon irrégulière ; sans mémoire, on retombe sur les mêmes fils déjà vus ou ignorés.

**Décision (autonome):** le problème est la cadence plus la mémoire : visite à échéance, et un fil vu une fois ne revient pas.

**Rationale:** c'est ce que les AC 1, 4 et 7 testent ; la lecture elle-même est l'affaire de Claude.

---

## 4. Unique Value Proposition

Options considérées :
- Alerte par mots-clés ou flux RSS : pas de lecture du fil entier, pas de jugement « où je peux aider ».
- Claude lit les fils en entier à cadence fixe : coûteux en temps de session mais seul à juger l'utilité.

**Décision (autonome):** Claude Code lit et choisit dans sa session, le serveur garde la cadence et la mémoire.

**Rationale:** cohérent avec l'epic (aucune clé d'API Anthropic côté serveur).

---

## 5. Functional Scope

Dedans : source (clé, rubriques, cadence, dernière visite), tâche « visiter une source » à échéance, dépôt des fils repérés, ajouter / ignorer / visite faite / passer avec raison, dédoublonnage.

Dehors : création et édition des sources hors cadence (seed ou route, OQ-SOURCEVISIT-1 de la story), Reddit, X, pause d'un lieu, bilan de session, score ou tri des fils par Claude au-delà du dépôt.

**Décision (autonome):** le périmètre de la story, sans ajout.

**Rationale:** les écrans de gestion et le bilan ne sont portés par aucune AC.

---

## 6. Core Features

### Feature: Échéance et tâche de visite

**Capability:** une source échue fait apparaître une tâche « visiter une source » avec dernière visite, cadence et statistiques ; une source non échue n'en fait pas apparaître.

**Acceptance Criteria:** AC-SOURCEVISIT-1 (testable, insuffisante)
- Proposed to storyman : P1, P2

**Test Approach:** tests serveur avec une horloge injectable ; l'UI affiche la fiche à partir d'une visite créée en base.

---

### Feature: Dépôt des fils repérés

**Capability:** Claude Code dépose la liste des fils (titre, réponses, âge, lien) ; le serveur les rattache à la visite, écarte les doublons, les fils déjà répondus, ignorés ou dans la session.

**Acceptance Criteria:** AC-SOURCEVISIT-2 (partiel), AC-SOURCEVISIT-7
- Proposed to storyman : P3, P7, séparer AC-7 en cas distincts

**Test Approach:** faux Claude Code qui dépose par `POST /api/tasks/{id}/results` ; cas : liste vide, doublon intra-visite, dépôt rejoué, fil déjà répondu. Lecture réelle des rubriques : QA manuelle.

---

### Feature: Trier les fils

**Capability:** ajouter un fil crée une tâche de réponse rattachée à la source et à la visite ; ignorer le mémorise pour les visites suivantes.

**Acceptance Criteria:** AC-SOURCEVISIT-3, AC-SOURCEVISIT-4
- Proposed to storyman : P4, P6, P8

**Test Approach:** tests serveur sur les actions (double ajout, ajouter puis ignorer, ignorer puis revisiter) ; test UI des états de fil.

---

### Feature: Clore ou passer la visite

**Capability:** « visite faite » date la visite et recalcule l'échéance ; « passer » garde la raison et reporte la source.

**Acceptance Criteria:** AC-SOURCEVISIT-5, AC-SOURCEVISIT-6 (contradictoire, OQ-SOURCEVISIT-2)
- Proposed to storyman : P5, P9

**Test Approach:** tests serveur avec horloge injectable : date de dernière visite, prochaine échéance, report après passage, « à reprendre demain ».

---

## 7. Critical Edge Cases

Voir la section « Acceptance Criteria challenge », P1 à P9. Les plus coûteux si oubliés : P2 (visites en double chaque jour), AC-6 sans date de départ, P4 (fils perdus ou faussement ignorés).

**Décision (autonome):** storyman reprend P1, P2, P4, P5 et P7 dans les AC ; P3, P6, P8 et P9 se règlent dans la conception.

**Rationale:** les cinq premiers changent ce que Nicolas voit ; les autres sont des règles internes.

---

## 8. Non-Functional Constraints

- Sécurité : routes d'API sous l'auth de `ninja-deploy` ; la story n'ajoute rien.
- Coût : aucun appel d'API Anthropic côté serveur.
- Performance : un dépôt de quelques dizaines de fils ; pas d'enjeu.
- Conformité : Nicolas pilote son propre compte et lit des pages publiques ; pas de lecture massive, une visite par source à sa cadence.

**Décision (autonome):** aucune contrainte propre à la story.

**Rationale:** le volume est faible et tout passe par l'API de l'epic.

---

## 9. External Dependencies

- Les forums eux-mêmes, lus par Claude in Chrome (non automatisable, QA manuelle).
- `forum-reply` : file de tâches, tâche de réponse, passage avec raison, fiche et règles du lieu, messages déjà publiés.
- Pas de nouveau service tiers.

**Décision (autonome):** aucune dépendance nouvelle.

**Rationale:** tout ce que la story utilise est dans `ninja` ou dans la session de Claude Code.

---

## 10. Major Risks

- Adoption : si la lecture de Claude est lente ou rate des rubriques, Nicolas retourne chercher à la main. Atténué par la QA manuelle de la lecture et par le préchargement de la tâche suivante (epic).
- Technique : l'identité d'un fil sert à tout (dédoublonnage, ignoré, déjà répondu) ; une mauvaise normalisation d'URL fait reproposer ou perdre des fils (OQ-SOURCEVISIT-4).
- Produit : cadence plus longue que 7 jours, angle mort sur les fils intermédiaires (P3).
- Dépendance : les noms de tâche et d'état de `forum-reply` ne sont pas figés (Gap-SOURCEVISIT-1).

**Décision (autonome):** risques acceptés avec les atténuations ci-dessus.

**Rationale:** aucun ne justifie de changer le périmètre.

---

## 11. Boundaries

Tout est nouveau ; seule la boucle d'actions (`GET` et `POST /api/actions`, `POST /api/tasks/{id}/results`) et la tâche de réponse viennent d'ailleurs (`action-loop-spike`, `forum-reply`).

```
  ui ──(HTTP)──→ package server [modified: source-visit]
  Claude Code ──(HTTP)──→ package server [modified: source-visit]
  package server ──(SQL)──→ Postgres [modified: source-visit]

  dans package server (interne, sens des dépendances) :
    source-visit ──→ file de tâches et lieux de forum-reply
```

Le sens est unique : `source-visit` crée des tâches dans la file de `forum-reply` et lit ses messages publiés, jamais l'inverse. Aucun module partagé (BR-PYRAMID-12).

### HTTP API of package `server` in app `ninja` — modified

Client code : package `ui`, Claude Code. Pas de route figée ici ; les noms ci-dessous sont des propositions pour designman, alignées sur `forum-reply` (résultats `kind`, actions en kebab-case).

```ts
type Source, Visit, SpottedThread, ThreadState

// kind de résultat déposé par Claude Code, à côté de thread, draft, published
type SpottedThreads = { kind: 'spotted'; threads: SpottedThread[] }

// ThreadState stocké : spotted | added | ignored
// « déjà dans la session » est dérivé (une tâche de réponse existe), non stocké
```

- Tâche de type `visit`, à côté de la tâche `reply` de `forum-reply`.
- `POST /api/tasks/{id}/results` : accepte `kind: 'spotted'` pour une tâche `visit`.
- `POST /api/actions` : types `thread-add`, `thread-ignore`, `visit-done`, et le passage avec raison déjà porté par `forum-reply`.
- Lecture de la visite (fiche, fils et états) par la lecture de la tâche, comme pour `forum-reply`.
- Création de la tâche `visit` : faite par le serveur quand la file est lue (OQ-SOURCEVISIT-3).

---

## Open Questions & Gaps

---

## Next Steps

- `rbc:storyman update` sur `source-visit` : AC-1 (P1, P2), AC-2 (séparer dépôt et lecture), AC-5 (P4), AC-6 (OQ-SOURCEVISIT-2, P5), AC-7 (séparer les cas, P7).
- `rbc:designman` : noms de tâche et d'actions alignés sur `forum-reply` (Gap-SOURCEVISIT-1), tables source / visite / fil, horloge injectable.
- QA manuelle de Nicolas : lecture réelle des rubriques et des 7 derniers jours, réveil de Claude Code, visite interrompue.
