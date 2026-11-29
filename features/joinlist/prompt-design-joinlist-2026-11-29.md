# Popup de liste d'attente : ce que le code a fait d'abord

29 novembre 2026, écrit sur la copie du canvas d'empreinte `65e6cbc444c3` (`rb-compound.css`). Le code fait référence pour ce qui suit. Ne change rien d'autre que ce qui est listé ici.

## Ce qui change

1. `Waitlist.dc.html` et `WaitlistField.dc.html` : nouvelle ligne de nouvel essai, sous la note du champ, dans le formulaire.
   - Après : `<div class="sk-field is-invalid"><p class="sk-field-error" role="status"><span class="sk-cross" aria-hidden="true"></span><span>The list did not answer. Your address is kept: try again in a moment.</span></p></div>`
   - Rendu : la croix et le texte, comme l'erreur d'adresse. Pas de lavis doré : il ne touche que `.sk-input-wrap`, absent de ce conteneur. Aucune règle CSS nouvelle.
   - Avant : rien. Pourquoi : l'API peut ne pas répondre, et la popup reste ouverte, l'adresse gardée, sans écran de remerciement.
   - À dessiner dans les planches : un état « liste injoignable » de `WaitlistField`, à côté de « wrong address ».
2. `Waitlist.dc.html` : le champ leurre, dans le formulaire, après le champ d'adresse.
   - Après : `<div class="rb-offscreen" aria-hidden="true"><label for="wl-website">Do not fill in this field</label><input id="wl-website" name="website" type="text" autocomplete="off" tabindex="-1"></div>`
   - Rendu : invisible, hors de l'écran, sans `required`, ni `hidden`, ni style en ligne. Ne le montre pas dans les planches.
   - Pourquoi : il piège les robots qui remplissent tous les champs.
   - Classe : `.rb-offscreen` vit dans `rb-tech.css`, une feuille du site seul. `rb-compound.css` ne la porte pas, et le canvas n'a pas à la définir.
3. `Waitlist.dc.html`, `WaitlistField.dc.html` : `[PRIVACY NOTICE]` devient un lien sans crochets.
   - Après : `<a href="/privacy">privacy notice</a>`, en minuscules, à la suite de « Robusta Build uses this address for that one message. »
   - Avant : `<a href="#privacy">[PRIVACY NOTICE]</a>`. Pourquoi : la page de confidentialité existera, le code y mène (`/privacy`, `/fr/privacy`, `/es/privacy`).
4. `WaitlistDone.dc.html` : la ligne `[IF YOU CONFIRM ADDRESSES: one more step, check your inbox and click the link.]` disparaît.
   - Pourquoi : la liste ne confirme pas les adresses.
5. `Waitlist.dc.html` : le bouton `join the waiting list` est `type="submit"` dans un `<form>` sans `action`, désactivé tant que le script du site n'a pas démarré. Il prend l'apparence du bouton désactivé du canvas.

## Ce qui ne change pas

- `rb-compound.css` et ses règles `.sk-popup`, `.sk-field`, `.rb-waitlist*`, `.rb-done*`.
- Les textes anglais des planches, y compris `one click to leave the list`.
- La planche `HomeTop.dc.html`.

## Retour attendu

- Le journal des passations à jour, empreintes des planches modifiées comprises.
