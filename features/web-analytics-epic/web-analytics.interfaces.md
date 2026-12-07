# Mesure d'audience : propositions d'interface

Document de travail de [web-analytics-epic](web-analytics.epic.md). Il compare ce que le site écrit pour mesurer, et ce qu'on peut savoir d'une visite sans suivre la personne. Il alimente OQ-WEBANALYTICS-3 et OQ-WEBANALYTICS-4.

## Ce qu'on peut savoir sans suivre personne

- À l'arrivée : la page d'entrée, la source (l'origine du referrer seulement, `https://www.google.com`, jamais l'URL complète), les paramètres `utm_*` d'une campagne, la Locale de la page, la langue du navigateur, une classe d'écran déduite de la largeur de fenêtre (mobile, tablette, desktop).
- Pendant la visite : les pages vues, les clics sur un lien ou un bouton, avec leur section et leur cible (un chemin interne, ou le seul domaine d'un lien sortant).
- En partant : la durée de lecture de la page, c'est-à-dire le temps où l'onglet était visible.
- Jamais : l'adresse IP, le user agent complet, la résolution exacte, le fuseau horaire, un cookie, le localStorage. Combinés, ces signaux font une empreinte qui reconnaît un navigateur sans cookie.
- Le pays demande que la collecte lise l'IP le temps d'une recherche dans une table GeoIP locale, sans l'écrire. Hors MVP.

## La session et sa durée

La question : relier les pages d'une même visite, pour en connaître la durée, sans identifiant qui suive la personne.

### 1. Aucune session

Chaque événement est isolé. On compte les pages vues et les clics, et chaque page envoie sa durée de lecture quand on la quitte.

- Durée de visite : non. Durée par page : oui.
- Rien n'est stocké, rien n'est dérivé de l'IP.
- Limite : on ne sait pas combien de pages lit une visite, ni par où elle sort.

### 2. Visite en mémoire (proposée)

Au premier chargement, le module note l'heure d'arrivée dans une variable JavaScript, puis compte les pages. Rien n'est écrit nulle part. Le site est une application hydratée : tant que le visiteur navigue de lien en lien, la page ne se recharge pas et la visite reste en mémoire. En partant, l'onglet envoie une seule fois la durée et le nombre de pages ; le serveur incrémente une tranche de durée (moins de 10 s, 10 à 30 s, 30 s à 2 min…).

- Durée de visite : oui, en tranches. Pages par visite : oui.
- Rien n'est stocké dans le navigateur, rien n'est dérivé de l'IP, et aucun identifiant de visite ne circule.
- Limites : un rechargement ou un lien ouvert dans un nouvel onglet commence une autre visite. Un visiteur qui revient demain est un nouveau visiteur, par construction.

### 3. Session en sessionStorage

Comme la 2, mais l'heure d'arrivée est écrite dans le `sessionStorage` de l'onglet : il survit au rechargement, et meurt à la fermeture de l'onglet.

- Durée de visite : oui, un peu plus juste que la 2.
- Le site écrit dans le navigateur : c'est un traceur au sens de l'article 82. L'exemption CNIL s'applique encore pour une mesure d'audience anonyme, avec l'information des visiteurs.
- Gain faible par rapport à la 2, pour une règle de plus à tenir.

### 4. Hash quotidien calculé par la collecte

La méthode de Plausible. La collecte calcule `hash(sel du jour + IP + user agent + site)`, ne garde que le hash, et détruit le sel chaque nuit.

- Visiteurs uniques par jour : oui, y compris d'un onglet à l'autre. Durée de visite : oui.
- Rien n'est stocké dans le navigateur, mais la collecte lit l'IP : c'est une donnée personnelle traitée, même si elle n'est jamais écrite.
- Coût : une rotation de sel à opérer, et un traitement de l'IP à justifier.

## Interfaces côté site

### A. Segment en petit

Le site appelle le module là où il se passe quelque chose.

```ts
beacon.page('/rb-compound');
beacon.track('github-clicked', { section: 'hero' });
```

- Pour : explicite, familier, chaque événement a un nom choisi.
- Contre : du code de mesure dans les composants ; le design system ne doit pas en porter, donc chaque clic se câble dans le site, autour des sections.

### B. Attributs déclaratifs

Le site pose un attribut, et un seul écouteur sur le document envoie l'événement.

```tsx
<a href={codeHref} data-intent="open-code">see the code on GitHub</a>
```

- Pour : aucune ligne de JavaScript par événement ; un nom stable même si le texte change.
- Contre : il faut que chaque composant du design system laisse passer l'attribut, et que la page copy le prévoie ; un oubli ne se voit pas.

### C. Captation automatique par section (proposée)

Un seul écouteur capte chaque clic sur un lien ou un bouton, et le nomme par l'`id` de la section la plus proche et par sa cible. Le router envoie les pages vues. Le site n'écrit rien de plus.

```ts
// what one click on the GitHub button of the boss section sends
{ t: 'click', path: '/rb-compound', section: 'boss', target: 'github.com' }
```

- Pour : zéro code de mesure, tout de suite, sur chaque page ; les sections du design system portent déjà un `id` (`top`, `agents`, `boss`, `pmf`).
- Contre : renommer un `id` de section casse la continuité des chiffres ; une interaction qui n'est ni un lien ni un bouton ne se voit pas.
- Compléments : `data-intent` (B) nomme un intent quand la section ne suffit pas ; `track()` (A) couvre le reste, une vidéo lancée par exemple.

### D. Intents, l'héritage de scribe-intel

Une action a un début, une fin, un échec, et des sous-actions.

```ts
const signup = beacon.intent('waiting-list');
signup.start();
signup.end();
```

- Pour : mesure la durée et l'abandon d'un parcours en plusieurs étapes.
- Contre : aucun parcours de ce genre sur les sites aujourd'hui ; c'est ce qui a rendu scribe-intel trop lourd. À garder pour plus tard, au-dessus de `track()`.

## Événements sur le fil

Un lot par envoi, par `navigator.sendBeacon` : il part même quand l'onglet se ferme, et n'attend pas de réponse. Le serveur n'écrit jamais l'événement : il incrémente les compteurs du jour qu'il touche, puis l'oublie.

```ts
type Batch = {
  v: 1;
  site: string;   // 'robusta.build'
  events: Event[];
};

type Event = {
  t: 'page' | 'intent' | 'leave';
  path: string;
  // page: ref (origin), utm, locale, lang, screen class
  // intent: name, or section and target; leave: durationMs, pages
};
```

## Proposition

- Interface : C, complétée par `data-intent` et `track()`.
- Visite : la 2, en mémoire, sa durée envoyée une fois en partant.
- Le module n'envoie rien quand le navigateur signale Global Privacy Control (`navigator.globalPrivacyControl`).
- Une ligne en pied de page informe les visiteurs : mesure d'audience anonyme, sans cookie.
