---
lastUpdate: '2026-12-06'
feature: robusta-math-home
infix: MATHHOME
status: ACTIVE
dependsOn: symetries-import
---

# Story : La page d'accueil Robusta Math

## Story

En tant qu'éditeur de robusta.build, je veux une page d'accueil « Robusta Math » sous `/math/`, qui présente les jeux de maths, afin d'attirer des visiteurs vers robusta.build, de montrer qu'on construit vite un vrai logiciel avec des agents, et de mener l'élève vers un jeu soigné, jouable et utile.

## Context & goal

Aujourd'hui `/math/` répond par un 302 vers `/math/symetries/en/` : aucune page ne porte la marque ni ne présente les jeux. Cette story livre la page qui remplace ce 302. Elle suit OQ-ROBUSTAMATH-2 : la home vit dans `apps/games`, avec les tokens du design system de robusta.build (Décisions structurantes de `math.epic.md`), sans changer le site v2 ni `netlify.toml`.

Le design et les textes se décident dans Claude Design, pas ici : le code porte le handoff (`prompt-code-*.md` et son journal `claude-code-handoffs.journal.md`) selon le skill `claude-design`. Le handoff et son journal sont posés à côté de cette story. Cette story ne fixe ni texte, ni lien, ni page légale que le canvas n'a pas décidés.

Elle liste les jeux en ligne à sa livraison : `/math/symetries/`. Le jeu des suites (`/math/suites/`, `suites-epic`) y entre par `suites-seo`, quand il est servi.

## Ce que la story fixe

- La page est une page statique d'`apps/games`, construite et déployée par la chaîne de `games-app-skeleton`, à l'adresse `/math/`.
- Les CSS du handoff sont copiés tels quels, jamais édités dans le dépôt ; le balisage est reproduit, le JavaScript ajouté par le code. Un changement de style se fait dans le canvas.
- Une carte par jeu publié, avec l'adresse `/math/<jeu>/` de la décision structurante de l'epic ; les textes et visuels viennent du canvas.
- Le 302 de `/math/` disparaît à la mise en ligne de la home, pas avant.

## Acceptance Criteria

- AC-MATHHOME-1 : Given un clean checkout de pyramids, When on lance la build d'`apps/games`, Then `math/index.html` existe, sans réseau ni fichier hors dépôt, et le contenu de la page est lisible sans script.
- AC-MATHHOME-2 : Given la page construite, When on la compare au handoff porté, Then les textes, la structure et les styles sont ceux du canvas, sans texte, lien ni page légale inventés ; un point que le handoff laisse en attente reste en attente et figure dans le rapport de port.
- AC-MATHHOME-3 : Given la home en ligne, When un visiteur ouvre `/math/`, Then il reçoit la page en 200, plus de redirection, et un clic sur la carte de Symétrie Stars mène à `/math/symetries/` (ou à sa langue si le canvas le décide).
- AC-MATHHOME-4 : Given la home, When le jeu des suites n'est pas servi, Then aucune carte ni lien ne mène à `/math/suites/` ; la carte est ajoutée par `suites-seo` quand la page des suites répond.
- AC-MATHHOME-5 : Given un téléphone étroit puis un écran large, When on charge la home, Then elle se lit et se parcourt sans défilement horizontal, avec des cibles tactiles utilisables (jouabilité d'abord), et elle suit les tokens du design system de robusta.build.
- AC-MATHHOME-6 : Given les cas limites, When ils sont rejoués, Then une adresse inconnue sous `/math/` reste en 404 ; les adresses `/math/symetries/`, `/en/` et `/es/` répondent comme avant ; `netlify.toml` et le site v2 sont inchangés ; la mise en ligne sans handoff porté est refusée.

## Boundaries

```
  app games [modified: robusta-math-home]
     │
     │ library
     ↓
  module design-system (tokens, inchangé)
```

### HTTP API of app `games` — modified

- `GET /math/` : la home Robusta Math, 200 (remplace le 302 vers `/math/symetries/en/`).
- `GET /math/symetries/`, `/en/`, `/es/` : inchangés.
- `GET /math/suites/` : hors de cette story ; son entrée dans la home vient avec `suites-seo`.
- Tout autre chemin sous `/math/` : 404, comme aujourd'hui.

Le sitemap, hreflang, canonical et données structurées de `/math/` sont l'affaire de `math-seo`.

## Open Questions & Gaps

### Gaps

- Gap-MATHHOME-1: Aucun canvas, design system ni handoff de la home n'existe : le CLAUDE.md de pyramids n'a pas de section `## Claude Design`. Qui les crée, et où vivent-ils ?
- Proposition: l'éditeur crée dans Claude Design le canvas de la home sur le design system de robusta.build, ajoute la section `## Claude Design` au CLAUDE.md de pyramids, et pose le handoff et son journal à côté de cette story ; le code attend le handoff.
- Rationale: design et textes se décident dans le canvas et le code ne les invente pas ; ce que seul l'éditeur peut faire, et la story ne peut pas être portée sans.
- Rloq: true
- Resolution:

## Documentation updates

- change `apps/games/games.archi.md` et `apps/games/README.md` — why: la home est une page de l'app, à côté des jeux.
- change `CLAUDE.md` du dépôt — why: la section `## Claude Design` des artefacts de la home (voir Gap-MATHHOME-1).
- change le commentaire `/math` de `apps/robusta-build/netlify.toml` et `robusta-build.archi.md` — why: `/math/` n'est plus un 302 (commentaire seul, la règle ne bouge pas).

## Dependencies

- `symetries-import` : la home mène à un jeu servi depuis pyramids, et le 302 actuel est celui qu'il laisse en place.
- `games-app-skeleton` : build, tests et déploiement de l'app.
- OQ-ROBUSTAMATH-1 et OQ-ROBUSTAMATH-2 : l'hébergement et le lieu de la home suivent leurs Propositions.
- Gap-MATHHOME-1 : le handoff Claude Design avant tout code.
