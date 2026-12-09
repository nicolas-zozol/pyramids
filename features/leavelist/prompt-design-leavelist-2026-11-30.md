# Pages de départ et de confidentialité : ce que le code a fait d'abord

30 novembre 2026, écrit sur la copie du canvas d'empreinte `65e6cbc444c3` (`rb-compound.css`). Le code fait référence pour ce qui suit. Ne change rien d'autre que ce qui est listé ici.

Deux pages nouvelles, faites de classes du design system (`.sk-article`, `.sk-field`, `.sk-btn`) et d'aucune règle neuve. Les textes ci-dessous sont les textes anglais du code ; le français et l'espagnol sont dans `seopyramids.config.ts`, et le canvas n'en a pas besoin.

## Ce qui change

1. Nouvelle planche `Leave.dc.html` : la page de départ de la liste d'attente Rooftop, état « idle ».
   - Après : dans `<main>`, un `<article class="sk-article" lang="en">` qui porte, dans l'ordre :
     - `<h1>Leave the waiting list</h1>`
     - `<p class="sk-article-lede">Type the address you joined with. It is removed from the list, and you get no message the day Rooftop opens.</p>`
     - `<form class="sk-field" novalidate>` sans `action`, avec `<label for="leave-email">Your email</label>`, puis `<div class="sk-field-row">` qui tient `<span class="sk-input-wrap"><input class="sk-input" id="leave-email" name="email" type="email" required autocomplete="email" placeholder="name@example.com"><span class="sk-check sk-field-ok" aria-hidden="true"></span></span>` et `<button class="sk-btn sk-btn--primary" type="submit">leave the list</button>`, puis `<p class="sk-field-error" id="leave-email-error"><span class="sk-cross" aria-hidden="true"></span><span>This does not look like an email address. Example: name@example.com.</span></p>`
   - Rendu : la colonne `.sk-article` du design system. Le bouton est `disabled` tant que le script du site n'a pas démarré, comme celui de la popup.
   - Avant : rien. Pourquoi : la note de la popup promet un départ, et FIX-JOINLIST-2 demandait un chemin jusqu'à lui.
2. `Leave.dc.html` : état « wrong address ».
   - Après : la même planche, `<form class="sk-field is-invalid" novalidate>`, l'`input` porte `aria-invalid="true"` et `aria-describedby="leave-email-error"`.
   - Rendu : l'erreur d'adresse apparaît, avec la croix, et le lavis doré couvre `.sk-input-wrap`. Aucune règle CSS nouvelle.
   - Pourquoi : un navigateur qui refuse l'adresse n'envoie rien.
3. `Leave.dc.html` : état « liste injoignable ».
   - Après : la planche idle, plus, à la fin du formulaire, `<div class="sk-field is-invalid"><p class="sk-field-error" role="status"><span class="sk-cross" aria-hidden="true"></span><span>The list did not answer. What you typed is still there: try again in a moment.</span></p></div>`
   - Rendu : la croix et le texte, comme la ligne de nouvel essai de la popup. L'adresse saisie reste dans le champ.
   - Pourquoi : l'API peut ne pas répondre.
4. `Leave.dc.html` : état « left ».
   - Après : le formulaire disparaît. À sa place, sous le chapeau : `<p role="status" tabindex="-1">Done. If this address was on the list, it is removed.</p>`, qui prend le focus.
   - Rendu : un paragraphe de la colonne `.sk-article`, sans classe.
   - Pourquoi : la confirmation est la même pour une adresse inscrite, inconnue ou déjà retirée : rien de visible ne distingue une adresse connue d'une inconnue.
5. Nouvelle planche `Privacy.dc.html` : la page de confidentialité, un `<article class="sk-article" lang="en">`, dans l'ordre :
   - `<h1>What Robusta Build keeps about you</h1>` et `<p class="sk-article-lede">The Rooftop waiting list is the only form of this site. Here is what it keeps.</p>`
   - `<h2>What is stored</h2>` puis une `<ul>` sans classe de trois lignes :
     - `Your registration: your email address, in lower case, and the date you joined. Kept until you leave the list, or until the message announcing Rooftop is sent.`
     - `Your exit token: a random code tied to your registration. It is not sent to you yet. Deleted with the registration.`
     - `The submissions caught by the hidden field: when something fills a field no visitor sees, the date, the address and the content of that field are kept. Kept with no time limit. Leaving the list does not delete them.`
   - `<p>The logs of the API contain no email address.</p>`
   - `<h2>Why</h2>` et `<p>To send you one message, the day Rooftop opens. Nothing else: no newsletter, no sale, no sharing.</p>`
   - `<h2>Leave the list</h2>`, puis `<p>Type your address on the leave page and your registration is deleted. <a href="/leave">leave the list</a></p>`, puis `<p>Anyone can remove an address by typing it: the page cannot tell who is typing. If someone removes yours, join again.</p>`
   - `<h2>Any other request</h2>` et `<p>To see what the hidden-field submissions hold about you, or to ask for their deletion, write to <a href="mailto:…">…</a>.</p>`
   - Rendu : les éléments nus de `.sk-article` (titres, liste à tirets, paragraphes). Aucune classe de plus. L'adresse du lien `mailto:` est celle du mécanisme de contact du site ; le canvas met l'adresse factice de ses autres planches.
   - Avant : rien. Pourquoi : la popup stocke des adresses, donc des données personnelles, et son lien menait nulle part (FIX-JOINLIST-1).
6. `Waitlist.dc.html`, `WaitlistField.dc.html` : le lien `privacy notice` mène désormais à une page construite.
   - Après : `<a href="/privacy">privacy notice</a>` pointe vers la planche `Privacy.dc.html`. Le texte et le lien ne changent pas.
   - Avant : le même lien, vers une page qui n'existait pas encore. Pourquoi : la page existe maintenant (`/privacy`, `/fr/privacy`, `/es/privacy`).

## Ce qui ne change pas

- `rb-compound.css` et toutes ses règles : les deux pages n'en ajoutent aucune.
- Les textes des planches de la popup, y compris `one click to leave the list`.
- La planche `HomeTop.dc.html`.

## Retour attendu

- Le journal des passations à jour, empreintes des planches ajoutées et modifiées comprises.
