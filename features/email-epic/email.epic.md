---
lastUpdate: '2026-12-02'
epic: email-epic
infix: EMAILSENDING
version: MVP
---

# Epic : Envoi d'emails depuis robusta.build

## Epic

En tant qu'éditeur de robusta.build, je veux que l'API envoie de vrais emails depuis un domaine authentifié, afin de confirmer une inscription, de rendre la désinscription possible depuis l'email reçu, et de ne plus dépendre d'aucune adresse saisie à la main.

## Contexte & architecture cible

Constat au 2026-12-02 : aucun service d'envoi n'est branché sur robusta.build. L'API (`apps/api`, Fastify 5 et Postgres, déployée en recette et en prod par `apps/api/deploy/deploy.sh`, secrets en SSM) n'envoie aucun email. The Race Was Great utilisait Resend (`src/libs/resend.ts`, `RESEND_API_KEY`) : référence à lire, jamais à modifier.

Conséquence sur la liste d'attente rooftop (`joinlist`, `leavelist`) :

- `POST /waitlists/rooftop` répond `{ status: 'joined' }` sans renvoyer de jeton. Un jeton de sortie est créé en base et `DELETE /waitlists/rooftop/{token}` existe, mais personne ne reçoit ce jeton.
- Aucun email de confirmation : l'inscrit n'a aucune preuve que son adresse est enregistrée.
- La sortie passe par la page `/leave` (`/fr/leave`, `/es/leave`, noindex), qui appelle `POST /waitlists/rooftop/leave` avec l'adresse : n'importe qui peut retirer une adresse, risque accepté (FIX-JOINLIST-2).

DNS et réception, constatés :

- DNS de robusta.build chez Hover (ns1 et ns2.hover.com).
- Réception chez Fastmail : MX `in1-smtp.messagingengine.com` et `in2-smtp.messagingengine.com`, SPF `v=spf1 include:spf.messagingengine.com ?all`, DMARC `v=DMARC1; p=none;`. Le fournisseur d'envoi doit cohabiter avec ce SPF et ce DMARC : sous-domaine d'envoi ou `include` ajouté au SPF.

Le chauffage (warm-up) du domaine d'envoi fait partie du travail : un domaine neuf qui envoie d'un coup est classé spam.

En local, le serveur n'envoie aucun vrai email : l'envoi est remplacé par une trace dans les logs, sans clé de fournisseur. Le branchement du serveur local sur le Postgres du Docker Compose de `apps/api` (`127.0.0.1:5442`) est traité à part, hors de cette epic.

```
  navigateur ──(HTTP)──→ app api ──(HTTP)──→ fournisseur d'envoi
                           │                       │
                           │ secret SSM            └─→ boîte du visiteur
                           └─→ Postgres
  Hover DNS : SPF, DKIM, DMARC du domaine d'envoi (hors dépôt)
  Fastmail  : réception, inchangée
```

## Boundaries

```
  navigateur ──(HTTP)──→ app api [modified: waitlist-confirmation-email]
                           │
                           └──(HTTP)──→ fournisseur d'envoi [new: email-provider-setup]
  infra (Terraform, SSM) ──(secrets)──→ app api [modified: email-provider-setup]
```

### library API of package `email` in app `api` — new

Seule porte de l'app vers le fournisseur : le reste de l'API n'appelle jamais Resend ni SES. Le fournisseur retenu se change dans cette implémentation seule.

```ts
type EmailMessage, SendResult

interface EmailSender {
  /** l'implémentation locale écrit dans les logs et n'envoie rien */
  send(message: EmailMessage): Promise<SendResult>;
}
```

### HTTP API of app `api` — modified

Les routes de la liste d'attente ne changent pas de signature : opt-in simple, l'inscription reste active dès le POST.

- `POST /waitlists/rooftop` : la réponse `{ status: 'joined' }` ne change pas ; l'API envoie en plus par `EmailSender` un court email de confirmation, avec le lien de sortie personnel, dans la langue de la page d'inscription.
- `DELETE /waitlists/rooftop/{token}` : inchangée, le jeton arrive désormais dans l'email.
- `POST /waitlists/rooftop/leave` et la page `/leave` : gardées jusqu'à la livraison de `waitlist-leave-link`.

## Fait

Rien de livré.

## À faire

- story à écrire : `email-provider-setup` — compte Resend, domaine d'envoi authentifié (SPF, DKIM, DMARC chez Hover, cohabitation avec Fastmail), clé en SSM par environnement, plan de chauffage du domaine
- story à écrire : `email-sender` — package `email` de `apps/api` derrière l'interface `EmailSender`, implémentation locale sans envoi, après `email-provider-setup`
- story à écrire : `waitlist-confirmation-email` — email envoyé à l'inscription rooftop, après `email-sender` ; opt-in simple, texte court de confirmation avec le lien de sortie, dans la langue de la page d'inscription (en, fr, es)
- story à écrire : `waitlist-leave-link` — le jeton de sortie existant arrive dans l'email, en-tête `List-Unsubscribe`, après `waitlist-confirmation-email` ; à sa livraison, la question de garder la page `/leave` se rouvre
- story à écrire : `email-bounces` — rebonds et plaintes du fournisseur retirent l'adresse de la liste, après `email-sender`

## Décisions structurantes

- 2026-12-02 — Le local n'envoie aucun vrai email : sans clé de fournisseur, l'implémentation de `EmailSender` écrit dans les logs. Pourquoi : un serveur local branché sur le Postgres du Docker Compose ne doit jamais écrire à de vraies personnes.
- 2026-12-02 — Le fournisseur d'envoi s'isole derrière un seul package `email` de `apps/api`. Pourquoi : le fournisseur peut changer sans toucher aux routes.
- 2026-12-02 — Le fournisseur d'envoi est Resend, derrière l'interface `EmailSender`. Pourquoi : déjà connu via The Race Was Great, une clé API suffit et le volume est minuscule ; SES reste possible plus tard grâce à l'interface.
- 2026-12-02 — Opt-in simple : l'inscription à la liste d'attente reste active dès le POST, l'email ne fait que la confirmer et porte le lien de sortie. Pourquoi : la solution la plus légère, l'inscrit ne voit aucun changement.
- 2026-12-02 — Le premier email est un court texte de confirmation avec le lien de sortie, dans la langue de la page d'inscription. Pourquoi : le minimum qui rend la sortie possible.
- 2026-12-02 — La page `/leave` par adresse est gardée jusqu'à la livraison de `waitlist-leave-link`, puis la question se rouvre. Pourquoi : c'est le seul moyen de sortie aujourd'hui, et la retirer défait FIX-JOINLIST-2.
- 2026-12-02 — L'envoi part d'un sous-domaine dédié de robusta.build, sans toucher aux enregistrements MX et SPF de Fastmail pour le domaine racine. Pourquoi : la réception reste intacte et la réputation d'envoi se chauffe à part.

## Open Questions & Gaps

Aucune entrée en attente.

## Hors scope

- Le branchement du serveur local sur le Postgres du Docker Compose de `apps/api`.
- Les emails marketing, newsletters et séquences : seuls les emails transactionnels de la liste d'attente sont visés.
- La réception des emails, qui reste chez Fastmail.
- Les autres apps (`apps/dakar`).
