---
lastUpdate: '2026-12-06'
feature: games-package
infix: GAMESPACKAGE
status: ACTIVE
dependsOn: symetries-import, assets-package
---

# Story : Le module games, le socle que les jeux de maths partagent

## Story

En tant qu'éditeur de robusta.build, je veux un module `packages/games` qui reprend de Symétrie Stars ce que le jeu des suites lit déjà (le stockage local et le bus audio, playlist comprise), afin que le deuxième jeu s'appuie sur ce socle au lieu de recopier du code, sans que Symétrie Stars change pour le joueur.

## Contexte & objectif

Après `symetries-import`, Symétrie Stars est dans `apps/games/symetries` et porte seul son stockage (`symstars:`), son audio (un `AudioContext`, un compresseur, un mute) et sa traduction. Le jeu des suites (artefact `index.html`, voir `suites-epic`) arrive dans une epic à part et a ses propres copies : une sauvegarde JSON sous `nplus1-album1-v2`, un moteur Web Audio, deux boutons (sons, musique) et une lecture de 8 mp3 en playlist avec fondu enchaîné.

Cette story extrait le socle, d'après OQ-ROBUSTAMATH-5 : seulement ce que le jeu des suites lit déjà, vérifié dans son code, après l'import et non avant (BR-PYRAMID-12). La vérification montre que le périmètre de l'epic est trop large : voir Gap-GAMESPACKAGE-1. L'extraction ne change ni les règles, ni l'apparence, ni les données d'un joueur ; le jeu des suites n'est pas touché (`suites-on-games-package` le fera).

## Ce que le module fixe

- Le stockage : lire et écrire des valeurs JSON dans `localStorage` sous le préfixe du jeu (`symstars:` pour symetries, aucun préfixe pour les suites, qui gardent leur clé), sans jamais lever d'exception (mode privé, quota).
- Le bus audio : un seul `AudioContext` créé au premier toucher, une chaîne master + compresseur, deux canaux coupables séparément (effets, musique). Symetries coupe les deux d'un seul bouton.
- La playlist (lue par les suites seulement) : une liste d'identifiants de morceaux lue en boucle, deux voies pour le fondu enchaîné, un morceau en erreur signalé au jeu. L'URL d'un morceau est fournie par le jeu, qui la tire de `AssetCatalog.trackPath` (OQ-GAMESPACKAGE-2).
- Reste dans les jeux : synthèse des effets, jingles, moteur génératif, instruments, thèmes (BR-PYRAMID-12).
- Hors module : traduction, splash et PWA, tant que le Gap-GAMESPACKAGE-1 n'est pas tranché.

## Acceptance Criteria

- AC-GAMESPACKAGE-1 : Given un clean checkout de pyramids, When on installe puis lance la build et les tests de `packages/games`, Then ils réussissent sans réseau, sans navigateur autre que celui des tests d'`apps/games`, et sans lire `apps/` ni `packages/assets`.
- AC-GAMESPACKAGE-2 : Given `apps/games/symetries` après l'extraction, When on cherche son stockage et son contexte audio, Then ils viennent de `packages/games` et le jeu ne porte plus de copie locale.
- AC-GAMESPACKAGE-3 : Given la build d'`apps/games` avant et après l'extraction, When on compare les pages de symetries, Then le comportement est identique : les 8 parcours Playwright passent, les clés `symstars:` sont inchangées (une PWA déjà installée garde ses données), et chaque langue reste un fichier HTML autonome.
- AC-GAMESPACKAGE-4 : Given un store de préfixe `symstars:` ou vide, When on écrit puis lit une valeur JSON, Then on la retrouve ; Given une clé absente ou illisible, Then la valeur par défaut revient ; Given `localStorage` qui lève une exception, Then lire rend le défaut, écrire ne fait rien, et aucune erreur ne remonte.
- AC-GAMESPACKAGE-5 : Given une page qui n'a reçu aucun toucher, When le jeu demande un son, Then rien ne joue et rien ne plante ; Given le premier toucher, Then le contexte est créé une seule fois, et un contexte suspendu est repris aux touchers suivants.
- AC-GAMESPACKAGE-6 : Given une playlist de trois identifiants, When un morceau se termine, Then le suivant démarre en fondu enchaîné et la liste reboucle ; Given un seul identifiant, Then il boucle ; Given un fichier en erreur, Then le jeu en est averti avec l'identifiant et la lecture ne boucle pas sur l'erreur ; Given le canal musique coupé, Then les mp3 se taisent et les effets restent audibles, et inversement.
- AC-GAMESPACKAGE-7 : Given les cas limites, When ils sont rejoués, Then un navigateur sans Web Audio laisse le jeu muet mais jouable ; une playlist vide ou un identifiant inconnu est refusé avec une erreur qui le nomme ; une coupure pendant un fondu coupe aussi la voie qui s'éteint ; le module n'exporte ni contenu de jeu (figure, instrument, niveau) ni dépendance vers une app.

## Boundaries

Un seul bloc : l'API du module. Il remplace l'esquisse de l'epic, où `Translator` sort (Gap-GAMESPACKAGE-1), `GameStore` suit le stockage réel de symetries (valeurs JSON avec défaut, pas des chaînes) et `AudioBus` gagne les deux canaux et la playlist, que les deux jeux imposent.

### library API of module `games` — new

Client code: app `games` (symetries ; suites après `suites-on-games-package`).

```ts
type Channel = 'effects' | 'music'
type TrackId = string // identifiant du catalogue de `assets`, ex. alison-night

interface GameStore {
  /** défaut si la clé est absente, illisible ou si localStorage lève */
  get<T>(key: string, fallback: T): T;
  /** ne lève jamais (mode privé, quota) */
  set(key: string, value: unknown): void;
}

interface AudioBus {
  /** à appeler à chaque toucher ; crée le contexte une fois, reprend un contexte suspendu */
  unlock(): void;
  /** le contexte et la sortie des effets, pour la synthèse propre au jeu ; null avant unlock ou sans Web Audio */
  context(): AudioContext | null;
  output(channel: Channel): AudioNode | null;
  setMuted(channel: Channel, muted: boolean): void;
  isMuted(channel: Channel): boolean;
  /** lit les morceaux en boucle, fondu enchaîné ; erreur si la liste est vide */
  playlist(ids: TrackId[]): void;
  stop(): void;
  /** appelé avec l'id d'un morceau dont le fichier ne charge pas */
  onTrackError(handler: (id: TrackId) => void): void;
}

function createGameStore(prefix: string): GameStore;
function createAudioBus(options: { trackUrl(id: TrackId): string }): AudioBus;
```

Client code, in app `games`:

```ts
import { createAudioBus, createGameStore } from '@robusta/games';
import { catalog } from '@robusta/assets';

const store = createGameStore('symstars:');
const bus = createAudioBus({ trackUrl: (id) => `music/${catalog.trackPath(id)}` });
document.addEventListener('pointerdown', () => bus.unlock());
bus.playlist(['alison-night', 'bit-forest-dark']);
```

## Open Questions & Gaps

### Gaps

- Gap-GAMESPACKAGE-1: OQ-ROBUSTAMATH-5 range traduction, splash et PWA dans ce que le jeu des suites lit déjà, mais il n'en lit aucun : garde-t-on ce périmètre ou seulement stockage et audio ?
- Proposition: stockage et bus audio seulement ; traduction, splash et PWA restent dans `apps/games/symetries` jusqu'à ce qu'un jeu les demande.
- Rationale: l'artefact des suites est en français seul, sans splash, sans manifeste ni service worker, et son epic prévoit un jeu `fr` seul ; le splash de symetries est un script simple, minifié à part, qui lit déjà `symstars:` et le contexte audio de la page avant le bundle, donc il ne peut pas importer le module. `suites-epic` cite pourtant la traduction parmi ce que le jeu consomme : elle suit cette réponse.
- Rloq: true
- Resolution:

### Open Questions

- OQ-GAMESPACKAGE-2: Le bus audio reçoit-il l'URL des morceaux du jeu, ou `packages/games` dépend-il de `packages/assets` pour les résoudre ?
- Proposition: le jeu fournit `trackUrl`, tirée de `AssetCatalog.trackPath` ; le module `games` ne dépend pas de `assets`.
- Rationale: les suites servent leurs mp3 sous `/math/suites/music/` et symetries n'en lit aucun, donc le dossier de service est propre à chaque jeu ; un module sans dépendance sort plus simplement du dépôt si un jour il doit servir un autre site. Cela retire la flèche `games` vers `assets` du schéma de l'epic.
- Rloq: true
- Resolution:

## Documentation updates

- create `packages/games/games.archi.md` — why: périmètre du module, ce qui y entre et ce qui reste dans les jeux (BR-PYRAMID-12).
- change `apps/games/symetries/symetries.archi.md` — why: stockage et audio viennent de `@robusta/games`, la traduction, le splash et la PWA restent locaux.
- change `apps/games/games.archi.md`, `root.archi.md`, `README.md` et `CLAUDE.md` (liste des modules, commandes, conventions d'import) — why: le nouveau module.
- change `math.epic.md` (Boundaries de `games`) — why: l'API réelle remplace l'esquisse (`epicman update`).

## Dependencies

- `symetries-import` : le code à extraire vit dans `apps/games/symetries`.
- `assets-package` : le catalogue qui nomme les morceaux de la playlist ; seul le client code l'utilise (OQ-GAMESPACKAGE-2).
- OQ-ROBUSTAMATH-4 : esbuild inline les modules dans le fichier unique par langue.
- OQ-ROBUSTAMATH-5 : le périmètre suit sa Proposition, corrigée par Gap-GAMESPACKAGE-1.
