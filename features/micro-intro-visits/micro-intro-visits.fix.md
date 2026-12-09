---
lastUpdate: '2026-12-01'
owner: micro-intro-visits.story.md
infix: HELLOVISITS
status: OPEN
---

# Fix : Le bandeau « new here? » de la home disparaît à la quatrième visite

## FIX-HELLOVISITS-1 — Un HEAD sur la home compte comme une visite (P2)

### Problem

Seules les requêtes `GET` de la home comptent (AC-HELLOVISITS-6) : un HEAD ou un POST ne pose aucun `Set-Cookie`. Sur le draft deploy Netlify, un HEAD répond 200 avec `rb_visits=1` et `rb_seen=1`.

### Context

Draft : https://6b0f237bdfd6488f3a7d1925--lambent-figolla-43f4bc.netlify.app

    curl -sI <draft>/            -> 200, Set-Cookie: rb_visits=1…, rb_seen=1…
    curl -X HEAD <draft>/fr      -> 200, mêmes deux Set-Cookie

Le code filtre déjà la méthode (`serve-landing.ts`, `request.method !== 'GET'`), testé en unitaire. La fonction edge (`netlify/edge-functions/hello-visits.ts`, déclarée dans `netlify.toml` sur `/`, `/fr`, `/fr/`, `/es`, `/es/`) semble recevoir le HEAD sous forme de GET depuis le CDN Netlify. Hypothèse non vérifiée. Introduit par le commit c8ddded.

### Intended fix

Trouver, côté Netlify, un moyen d'empêcher un HEAD de compter, puis le vérifier sur un nouveau draft deploy.

### Resolution proposal

- Piste à instruire : restreindre la méthode dans la config de la fonction edge, en ligne (`export const config`) ou dans `netlify.toml`.
- Piste à instruire : un en-tête qui distingue le HEAD, ou une transformation de la réponse.
- Contrainte : vérification sur un draft deploy (`npx netlify-cli deploy --dir=apps/robusta-build/dist/client --no-build` après `yarn build:robusta`), jamais `--prod`.

- Fixed:
