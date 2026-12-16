# Logo de l'en-tête et hero allégé de la page RB Compound

12 décembre 2026, écrit sur la version `1796767329-8c53` du canvas. Le code fait référence pour ce qui suit : il n'y a rien à porter côté Claude Code. Ne change rien d'autre que ce qui est listé ici.

Le logo est dans le dépôt : `packages/robusta-design-system/assets/logo-robusta.webp` (148 × 84 px, 7 Ko), soit `/Users/nicolaszozol/code/robusta/pyramids/packages/robusta-design-system/assets/logo-robusta.webp` sur le Mac.

## A — Logo de l'en-tête, sur toutes les planches qui ont `rb-nav`

Dans `.rb-logo-mark`, remplace le texte « 💪🏗️ » par :
`<img src="assets/logo-robusta.webp" alt="" width="148" height="84">`

Le span garde `aria-hidden="true"`. Copie le logo en `project/assets/logo-robusta.webp`. Le pied de page (`BrandLogo`) garde ses emoji.

## B — Hero de la page RB Compound (`RbcTop.dc.html`)

- Supprime le kicker `<p class="rb-kicker">` (la flèche et « RB Compound · agents for Claude Code »).
- Le h1 devient, avec une espace entre les deux spans :
  `<h1 class="rb-hero-title"><span class="rb-hero-marker">RB Compound</span> <span class="rb-hero-tagline">Enterprise grade agents suite</span></h1>`
- Supprime `<div class="rb-actions">` (le bouton « see the code on GitHub ») et `<p class="rb-hero-note">` (la ligne de licence). La console d'installation reste sous les paragraphes.
- Dans la cascade, à côté de « you approve », « and only then, the code: » devient « then code, test & review ».
- Dans l'encart de licence sous l'exemple de run (`.rb-offer`), `<p class="sk-callout">` devient `<p class="sk-callout rb-offer-github">`, avec pour premier enfant `<span class="sk-github" aria-hidden="true"></span>`. Le texte ne change pas.

Les versions fr et es des textes vivent dans le code seulement.

## C — `rb-compound.css`

Ajoute ces quatre blocs tels quels, sans ligne vide avant ni après. Ne modifie ni ne supprime aucune autre règle.

1. Juste après la `}` qui ferme `.rb-offer > .sk-callout { … }` :

```css
/* the callout of the license and the code: the mark of GitHub, faint, behind its text on the right */
.rb-offer-github { isolation: isolate; }
.rb-offer-github > .sk-github {
  position: absolute;
  z-index: -1;
  top: 50%;
  right: var(--sp-4);
  width: 72px;
  height: 72px;
  opacity: 0.1;
  transform: translateY(-50%) rotate(-8deg);
}
```

2. Juste après la ligne `.rb-logo-mark { font-size: 30px; line-height: 1; white-space: nowrap; }` :

```css
/* the drawn mark, in the place of the two emoji: 1.4 times the size of the mark, 42px, then 34px on a narrow screen */
.rb-logo-mark > img { display: block; width: auto; height: 1.4em; }
```

3. Juste après la `}` qui ferme `.rb-hero-title { … }`, avant `.rb-hero-lede {` :

```css
/* the name of the product alone, under a stroke of the gold marker of the secondary button (.sk-btn--secondary) */
.rb-hero-marker {
  position: relative;
  z-index: 0;
  padding: 0 0.06em;
}
.rb-hero-marker::before {
  content: "";
  position: absolute;
  z-index: -1;
  inset: 0.5em -0.08em 0.12em;
  background: var(--brand-secondary);
  -webkit-mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 40' preserveAspectRatio='none'><path d='M4,9 Q50,3 100,6 T196,4 Q199,20 197,35 Q150,39 100,36 T3,37 Q1,22 4,9 Z'/></svg>") no-repeat center / 100% 100%;
          mask: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 40' preserveAspectRatio='none'><path d='M4,9 Q50,3 100,6 T196,4 Q199,20 197,35 Q150,39 100,36 T3,37 Q1,22 4,9 Z'/></svg>") no-repeat center / 100% 100%;
  transform: rotate(-1deg);
}
/* the rest of the heading, on its own line under the name, at half its size and without the marker */
.rb-hero-tagline {
  display: block;
  margin-top: var(--sp-3);
  font-size: 0.5em;
  letter-spacing: -0.5px;
}
```

4. Dans `@container rb-sec (min-width: 1024px)`, juste après la ligne `.rb-cascade > li:nth-child(7) { … }`, indenté de deux espaces :

```css
  /* the cascade against the right edge: as wide as its widest row, the code block */
  .rb-hero > .rb-cascade { max-width: calc(var(--sp-5) * 4 + 22rem); margin: 0 0 0 auto; }
```

La copie du dépôt est `apps/robusta-build/src/styles/rb-compound.css` : elle fait foi en cas de doute.

## Critères d'acceptation

- À 1440 px : « RB Compound » est sous un trait or, et « Enterprise grade agents suite » est sur la ligne suivante, deux fois plus petit, sans trait. La cascade touche le bord droit du contenu. Le hero n'a plus ni kicker, ni bouton GitHub, ni ligne de licence.
- À 375 px : la cascade passe sous le texte, comme avant.
- Le logo GitHub apparaît en fond de l'encart de licence, à droite, très pâle.
- Si `rb-compound.css` n'a pas changé depuis la version `1796767329-8c53`, les 12 premiers caractères de son sha256 sont `6be23b0832c7`, comme dans le dépôt.

## Ce qui ne change pas

- Le pied de page et son `BrandLogo`.
- La console d'installation et ses deux commandes.
- Le reste de `RbcTop.dc.html` et des autres planches.

## Retour attendu

L'id de la nouvelle version du canvas, et les 12 premiers caractères du sha256 de `rb-compound.css`, de `RbcTop.dc.html` et de chaque planche d'en-tête modifiée. Claude Code les reporte dans `features/copywriting/journal-passations-claude-code.md`.
