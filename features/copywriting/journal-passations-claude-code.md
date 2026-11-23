# Passations du canvas vers Claude Code (site robusta.build)

Ce journal sert à répondre vite à une question : qu'est-ce qui a changé dans le canvas depuis le dernier prompt donné à Claude Code ?

- Canvas : https://claude.ai/artifact/B6GWGUGNPvLpiCxgKXkSD4 (slug `51b7a916-6b74-4945-bf99-04cab82f2b57`)
- Design system : https://claude.ai/artifact/Q2BpVLAEBE3XaWWfjHercA (slug `ba6c99aa-148b-4969-b3fa-df3634019de3`)

## Méthode pour la prochaine passation

1. Lister les fichiers du canvas et comparer leurs empreintes à la table du bas : un fichier dont l'empreinte diffère a changé depuis la dernière passation.
2. Lire les fils de commentaires créés ou continués depuis la date de la dernière passation.
3. Un identifiant de version commence par l'heure Unix de sa publication : `1795348934` est le 22 nov. 2026 à 12:02:14 UTC. Une version qui ne vient pas d'une session de design est un enregistrement fait à la main depuis la page.
4. Écrire le prompt de mise à jour, ajouter une ligne au tableau, remplacer la table d'empreintes et la liste des points en attente.

## Passations

| Date (UTC) | Fichier du prompt | Version du canvas | Design system | Contenu |
|---|---|---|---|---|
| 21 nov. 2026, 18:04 | `prompt-code-home-et-rb-compound.md` | `1795284080-4085` | non cité | Haut de la home, bas de la page RB Compound. Remplacé par celui du 22 au matin. |
| 22 nov. 2026, 08:58 | `prompt-code-site-2026-11-22.md` | `1795337909-26b0` | `1795334936-a82c` (README), `1795337449-d1f6` (bundle) | Casse des phrases sur tout le site, hero et cartes de la home, prix et pied de page de la page RB Compound, champ `rloq`. |
| 22 nov. 2026, soir | `prompt-code-site-2026-11-22-soir.md` | `1795348934-0f76` | `1795382820-08ec` | Complète celui du matin : testimonial sans bulles, phrases des étages et des cartes, mini-schéma de la carte RB Compound, hero de la page RB Compound, popup de liste d'attente (proposée). |

Les prompts sont des fichiers remis à Nicolas dans la conversation de design. Ils ne sont pas dans ce projet.

## Points en attente au 22 novembre au soir

- Ligne de prix de la carte RB Compound de la home : Nicolas a demandé de la supprimer (fil `f1c48359`), un enregistrement de la page l'a remise. Le canvas la montre encore.
- Popup de liste d'attente (page « 5 · waiting list », fil `4e2f1afc`) : pas encore relue par Nicolas. Il manque l'adresse d'envoi du formulaire, la page de confidentialité, la décision sur la double confirmation, et la confirmation des trois promesses.
- Note en italique de la carte Rooftop : le canvas ne charge pas de face italique d'IBM Plex Sans.
- Carte RB Compound : elle dit « six agents », le mini-schéma en montre cinq ; le pingouin se teinte sur le fond de la carte ; la carte Rooftop garde un vide à 1280 px.
- Depuis le matin : lien d'achat Stripe, mention de TVA, fichier du logo pour les en-têtes.
- Aucun des fils cités dans les prompts du 22 novembre n'a de réponse « Porté dans le site » : treize fils sont ouverts.
- La copie du design system embarquée dans le canvas est à la version `1795338491-813f`, sans la catégorie Articles arrivée ensuite.

## Empreintes du canvas à la version `1795348934-0f76`

Douze premiers caractères du SHA-256 de chaque fichier sous `project/`. Les planches « -360 » ne font qu'importer leur planche à 360 px : elles ne sont pas listées.

| Fichier | SHA-256 |
|---|---|
| `BossB.dc.html` | `79426eae9b1d` |
| `BossC.dc.html` | `c9a0853c420d` |
| `BossD.dc.html` | `e657745761e6` |
| `BossE.dc.html` | `6a5a70b01257` |
| `BossF-fr.dc.html` | `cc525786736a` |
| `BossF.dc.html` | `5a20e72629bc` |
| `Home.dc.html` | `bbe8f6310731` |
| `HomeEnd.dc.html` | `3f616e55b622` |
| `HomeTop.dc.html` | `a7ff3d738773` |
| `HomeWork.dc.html` | `36abb62f4059` |
| `Main.dc.html` | `b58897131f9e` |
| `RbCompound.dc.html` | `78c42e40b36a` |
| `RbDocs.dc.html` | `8e4148c4da47` |
| `RbcEnd.dc.html` | `06951767a864` |
| `RbcPmf.dc.html` | `061e33679a25` |
| `RbcTop.dc.html` | `8103be97817d` |
| `Rooftop.dc.html` | `8336cd270f8d` |
| `SiteMap.dc.html` | `69c170a1f068` |
| `Waitlist.dc.html` | `ff60fcfaa5ca` |
| `WaitlistDone.dc.html` | `c4a4822ca66d` |
| `WaitlistField.dc.html` | `8fc0d94864e9` |
| `rb-compound.css` | `c2ac63499df2` |
| `canvas.json` | `4bfd1c0242e3` |
| `ds/robusta/components/bundle.css` | `f1e92637bb31` |
| `ds/robusta/tokens.css` | `10f599f5680c` |
| `ds/robusta/tokens.json` | `bfc482a32903` |
