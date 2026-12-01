---
lastUpdate: '2026-11-30'
owner: joinlist.story.md
infix: JOINLIST
status: CLOSED
grain: BATCH
---

# Fix : Liste d'attente Rooftop, mise en ligne de la popup

## FIX-JOINLIST-1 — Page de confidentialité absente dans les trois Locales (P1)

### Problem

La popup de la liste d'attente Rooftop renvoie vers la page de confidentialité du site, qui doit dire ce qui est stocké, pourquoi, combien de temps et comment quitter la liste. Cette page n'existe dans aucune des trois Locales (`en`, `fr`, `es`).

### Context

La popup stocke des adresses email, donc des données personnelles. Une soumission piégée par le champ leurre est gardée en quarantaine pour toujours, avec sa date, son adresse et le contenu du leurre, sans purge (décision actée dans la story). Pas de mise en ligne de la popup sans cette page.

### Intended fix

Publier une page de confidentialité dans les trois Locales, liée depuis la popup. Elle nomme les données stockées, la finalité, la durée de conservation de chaque catégorie (inscrits, soumissions piégées) et la façon de quitter la liste.

### Resolution proposal

- Une page par Locale (`/privacy`, `/fr/privacy`, `/es/privacy`), rédigée avec le même contenu que la note de la popup
- La page annonce la conservation sans limite des soumissions piégées (date, adresse, contenu du leurre, sans purge)
- La page décrit le départ de la liste tel que FIX-JOINLIST-2 le rend possible, jamais une promesse sans chemin
- Arbitrage (Nicolas, 2026-11-30) : Claude Code rédige le texte des trois Locales à partir de la note de la popup, dans la mise en page des articles ; relecture par Nicolas avant le commit, puis un prompt pour Claude Design

- Fixed: 2026-11-30, leavelist

## FIX-JOINLIST-2 — Aucun chemin pour quitter la liste d'attente (P1)

### Problem

La note de la popup promet qu'un visiteur peut quitter la liste, et l'API de la story offre une route de désinscription. Rien n'y amène le visiteur : ni lien dans un email, ni page.

### Context

La story tient la route pour quitter la liste : un jeton aléatoire par inscription, `DELETE /waitlists/rooftop/{token}`, jamais une adresse (section « Quitter la liste »). La promesse « un clic pour quitter la liste » reste dans la note de la popup, mais aucun lien ni aucun écran n'amène le visiteur à cette route. La story joinlist n'envoie aucun email, donc aucun lien de désinscription ne part avec un message.

### Intended fix

Donner au visiteur un chemin simple jusqu'à la route de désinscription, par une page du site dans les trois Locales, sans compte ni cookie. La page de confidentialité y renvoie.

### Resolution proposal

- Une page de désinscription par Locale, qui appelle la route de l'API et confirme le départ
- Un lien signé dans chaque email envoyé à un inscrit, quand l'envoi existera
- Écarté : un départ par réponse à un email, qui exige une main humaine et ne tient pas la promesse d'un clic
- Contrainte : une adresse inconnue reçoit la même réponse qu'une adresse retirée, pour ne pas révéler qui est inscrit
- Arbitrage (Nicolas, 2026-11-30) : une page de départ par Locale où l'inscrit tape son adresse, et l'API retire cette adresse ; n'importe qui peut retirer une adresse, risque accepté pour une liste d'attente

- Fixed: 2026-11-30, leavelist

## FIX-JOINLIST-3 — Espace manquant dans la classe du formulaire invalide (P3)

### Problem

Quand l'adresse saisie est refusée, le formulaire de la popup doit recevoir la classe d'état invalide en plus de sa classe de base. Il reçoit une classe unique collée, et le style d'adresse erronée ne s'applique jamais.

### Context

Dans `apps/robusta-build/src/landing/WaitlistPopup.tsx`, ligne 97 :

    className={`sk-field rb-waitlist-form${wrong ? 'is-invalid' : ''}`}

Avec `wrong` vrai, la classe rendue est `rb-waitlist-formis-invalid`.

### Intended fix

Séparer la classe de base et la classe d'état par un espace, pour que l'état invalide s'ajoute à la classe de base.

- Fixed: 2026-11-30, leavelist
