# Questions et décisions : api-deploy

**Date :** 2026-11-30
**Branche :** epic/robusta-v2, à `15ea518`
**Requête :** `boss atw new story api-deploy` — story hors epic, jusqu'au submit. Mode atw : boss tranche les RLOQ.

Ce fichier journalise les décisions prises seul par boss. À relire après coup.

---

- D1 — atw — api-deploy.story.md — decided: run on the current branch epic/robusta-v2, no feat/api-deploy branch. Why: the request names this branch; the atw preset would expect feat/api-deploy. Cost-if-wrong: reversible-in-story. Confidence: high.
- D2 — atw OQ-APIDEPLOY-1 — api-deploy.story.md — decided: the Proposition, an exact list of recette origins kept in the repo (branch deploy, previews in use); a preview is accepted by adding its origin and redeploying. Why: the app keeps exact origins as its contract requires; a pattern in the app or a CORS rule in Caddy was set aside, both move the rule out of the app; reading open previews from the Netlify API was set aside as heavier. Cost-if-wrong: reversible-in-story. Confidence: medium.
- D3 — atw Gap-APIDEPLOY-3 — api-deploy.brainstorm.md — decided: the Proposition, before the DNS record the proof is the container on 127.0.0.1:7317 and Caddy knowing the site (a request with the Host answers a redirect to HTTPS); the routing proof through Caddy follows Dep 2. Why: Caddy gets the certificate only once the name resolves, so a --resolve request cannot finish its TLS handshake; a self-signed or internal issuer was set aside, it would change the shared Caddy. Cost-if-wrong: reversible-in-story. Confidence: high.
- D4 — atw OQ-APIDEPLOY-4 — api-deploy.brainstorm.md — decided: the Proposition, restart the previous tag after a failed start, steps ordered so pull and SSM failures leave the old container untouched; AC-APIDEPLOY-6 reworded in two. Why: blue/green needs a second port outside the infra registry and two Caddy reloads per deploy, for one maintainer and no user. Cost-if-wrong: reversible-in-story. Confidence: high.
- D5 — atw Gap-APIDEPLOY-1 — api-deploy.design.md — decided: the Proposition, after a reboot Docker restarts the container with the DATABASE_URL of its last deploy; a password change in the parameter needs a redeploy. Why: re-reading the parameter at each container start needs aws in the image or a systemd unit owned by the infra repo; the guarantee that counts, built on the machine and never transmitted, holds. Cost-if-wrong: reversible-in-story. Confidence: high.
