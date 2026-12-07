---
lastUpdate: '2026-12-06'
feature: suites-on-games-package
infix: SUITESONGAMES
status: ACTIVE
dependsOn: suites-import, games-package
---

# Story : Le jeu des suites sur le module games

## Story

En tant qu'éditeur de robusta.build, je veux que le jeu des suites lise le stockage et le bus audio de `packages/games` au lieu de ses copies locales, afin qu'un seul code porte ces deux services pour les deux jeux, sans que le joueur voie ou entende autre chose.

## Contexte & objectif

Après `suites-import`, le jeu est un dossier `apps/games/suites` qui porte ses propres copies : une sauvegarde JSON sous `nplus1-album1-v2` (`SAVE`, `persist`), un contexte Web Audio avec master et compresseur, deux boutons (sons, musique) et deux lecteurs `Audio` en fondu enchaîné pour les 8 mp3. `games-package` en a extrait le socle depuis symetries ; cette story rebranche les suites dessus. Elle ne change ni les règles, ni l'apparence, ni les données d'un joueur.

Le périmètre suit Gap-GAMESPACKAGE-1 (`features/math-epic/games-package/games-package.story.md`) : stockage et bus audio seulement. Pas de traduction, de splash ni de PWA : le jeu est en français seul. Le moteur génératif, les sprites, les scènes et l'interpréteur Python restent dans `apps/games/suites` (OQ-ROBUSTAMATH-5, BR-PYRAMID-12).

La lecture du code du jeu montre trois écarts avec l'API de `games-package` : le bus ne signale pas la fin d'un morceau, ne fixe pas les niveaux sonores du jeu, et les deux canaux ne se coupent pas comme les boutons du jeu (voir Gap-SUITESONGAMES-1 et OQ-SUITESONGAMES-2).

## Ce que la story fixe

- Stockage : `createGameStore('')` (aucun préfixe) et la clé `nplus1-album1-v2`, inchangées. Le jeu garde sa forme d'objet (`tracks`, `cards`) et sa validation de lecture ; il ne garde ni `localStorage` ni `JSON.parse` directs.
- URL des morceaux : le jeu fournit `trackUrl` (OQ-GAMESPACKAGE-2) et rend `music/<id>.mp3`, le chemin que `suites-import` sert sous `/math/suites/music/`. Le catalogue `assets` reste lu à la build seulement : l'exemple de `games-package` qui préfixe `catalog.trackPath(id)` donnerait `music/rock-8bits/<id>.mp3`, un fichier que la page ne sert pas.
- Le jeu garde sa table courte (`boss`, `menu`, `forest`…) vers les identifiants du catalogue, et sa liste mêlant morceaux mp3 et morceaux générés, qui change à chaque section.
- Synthèse des effets, ampli de guitare, bruit, jingles et ad-libs (`speechSynthesis`) restent dans le jeu ; ils se branchent sur le contexte et les sorties du bus.
- La page publiée reste un `index.html` autonome, `noindex` tant que `suites-seo` n'est pas livrée, avec le module inliné par esbuild (OQ-SUITESALBUM-6, OQ-ROBUSTAMATH-4).

## Acceptance Criteria

- AC-SUITESONGAMES-1 : Given un clean checkout, When on installe puis lance la build d'`apps/games`, Then `math/suites/index.html` est autonome, `@robusta/games` y est inliné, et le code source du jeu ne contient plus ni `localStorage`, ni `new AudioContext`, ni `new Audio` ; Given une build sans le module, Then elle échoue.
- AC-SUITESONGAMES-2 : Given une sauvegarde écrite sous `nplus1-album1-v2` avant la story, When le joueur ouvre le jeu, Then sa progression et sa carte sont restaurées à l'identique, la clé et le contenu écrits sont inchangés, et « tout effacer » vide toujours la sauvegarde ; Given un contenu illisible ou sans `tracks`, Then le jeu repart d'une sauvegarde vide.
- AC-SUITESONGAMES-3 : Given la page ouverte sans aucun toucher, When le jeu demande un son ou un morceau, Then rien ne joue et rien ne plante ; Given le premier toucher, Then un seul contexte est créé et les effets sont audibles.
- AC-SUITESONGAMES-4 : Given une piste qui enchaîne mp3 et morceaux générés, When un mp3 se termine, Then la lecture passe à l'entrée suivante de la liste du jeu, comme avant ; Given un mp3 en erreur, Then le jeu est averti avec l'identifiant et joue le morceau généré de remplacement, sans boucler sur l'erreur ; Given un mp3, Then il est demandé en `music/<id>.mp3` et, dans le jeu servi, répond en 200.
- AC-SUITESONGAMES-5 : Given les boutons du jeu, When on coupe « sons » ou « musique », Then le comportement est celui d'avant (OQ-SUITESONGAMES-2) : musique coupée, les mp3 et les morceaux générés se taisent et les effets restent ; sons coupé, plus aucun effet ni ad-lib. Les niveaux de sortie (effets, musique, mp3) sont ceux d'avant la story.
- AC-SUITESONGAMES-6 : Given le parcours de fumée de `suites-import` (10 pistes et la finale), When on le rejoue sans le modifier, Then il passe, sans erreur de page ni requête locale en échec.
- AC-SUITESONGAMES-7 : Given les cas limites, When ils sont rejoués, Then un navigateur sans Web Audio laisse le jeu muet mais jouable ; un `localStorage` qui lève une exception ou le mode privé ne plante pas et ne garde rien ; un mp3 en 404 retombe sur le générateur ; une coupure pendant un fondu coupe aussi la voie qui s'éteint ; `packages/games` n'exporte ni moteur génératif, ni sprite, ni interpréteur.

## Boundaries

Le jeu est client code du module `games` ; l'API de `games-package` change si Gap-SUITESONGAMES-1 suit sa Proposition. Rien d'autre ne bouge, ni `assets`, ni les adresses publiques.

### library API of module `games` — modified

Client code: app `games`, jeu `suites`. Ajouts proposés à `AudioBus` (Gap-SUITESONGAMES-1), le reste du bloc de `games-package` est inchangé :

```ts
interface AudioBus {
  /** joue un seul morceau, fondu enchaîné depuis le précédent ; ne boucle pas la liste */
  play(id: TrackId): void;
  /** appelé quand le morceau en cours se termine ; le jeu choisit la suite */
  onTrackEnd(handler: (id: TrackId) => void): void;
}
function createAudioBus(options: { trackUrl(id: TrackId): string; levels?: Partial<Record<Channel | 'master', number>> }): AudioBus;
```

Client code, in app `games` (jeu `suites`) :

```ts
import { createAudioBus, createGameStore } from '@robusta/games';

const store = createGameStore('');
const save = store.get('nplus1-album1-v2', { tracks: {}, cards: {} });
const bus = createAudioBus({ trackUrl: (id) => `music/${id}.mp3`, levels: { master: 0.8, music: 0.5 } });
bus.onTrackEnd(() => playNextOfTheList());
```

## Open Questions & Gaps

### Gaps

- Gap-SUITESONGAMES-1: L'API du bus de `games-package` ne couvre pas le jeu (pas de fin de morceau, pas de lecture d'un seul morceau, pas de niveaux) : l'étend-on avant cette story ?
- Proposition: oui, `games-package` ajoute `play(id)`, `onTrackEnd(handler)` et `levels` (master 0,8, musique 0,5 ; le mp3 à 0,7 dans la voie musique), et fait fondre `stop()` sur 0,6 s ; le jeu garde sa liste.
- Rationale: la liste du jeu mêle mp3 et morceaux générés et change de morceau à chaque section ; `playlist(ids)` boucle une liste de mp3 et ne laisse pas le jeu choisir. Aucune de ces trois choses n'est propre aux suites : symetries peut les ignorer.
- Rloq: true
- Resolution:

### Open Questions

- OQ-SUITESONGAMES-2: Le bouton « sons » du jeu coupe tout, musique comprise ; le bus coupe effets et musique séparément : garde-t-on le comportement du jeu ?
- Proposition: oui, côté jeu : « sons » coupé coupe les deux canaux, « musique » ne touche que le canal musique ; la musique se rallume selon l'état de son bouton.
- Rationale: le joueur n'entend aucune différence ; aligner le jeu sur les canaux séparés changerait ce qu'il entend et ce que disent les boutons.
- Rloq: true
- Resolution:

## Documentation updates

- change `apps/games/suites/suites.archi.md` — why: le jeu lit stockage et bus audio dans `@robusta/games`, ce qui reste local, la table des identifiants.
- change `packages/games/games.archi.md` — why: le deuxième consommateur du module et l'API étendue (Gap-SUITESONGAMES-1).
- change `suites.epic.md` (Boundaries de `games`) — why: l'API réelle de `AudioBus` ; `epicman update`.

## Dependencies

- `suites-import` : le jeu et son parcours de fumée existent dans `apps/games/suites`, les mp3 sont servis sous `music/<id>.mp3`.
- `games-package` : le module existe ; Gap-GAMESPACKAGE-1 et OQ-GAMESPACKAGE-2 sont suivies, Gap-SUITESONGAMES-1 attend son API.
- OQ-ROBUSTAMATH-5, OQ-SUITESALBUM-1 (le dépôt fait foi), 5 et 6 : suivies sans être rouvertes.
