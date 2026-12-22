---
lastUpdate: '2026-12-02'
feature: email-provider-setup
infix: EMAILPROVIDER
status: ACTIVE
resolved: '2026-12-16'
---

# Story : Resend et un domaine d'envoi authentifié, prêts pour la recette et la prod

## Story

En tant qu'éditeur de robusta.build, je veux un compte Resend relié à un domaine d'envoi authentifié et une clé d'API disponible pour l'API de recette et de prod, afin que `email-sender` puisse envoyer de vrais emails qui n'arrivent pas en spam, sans toucher à la réception Fastmail.

## Contexte & objectif

Aucun service d'envoi n'est branché aujourd'hui. L'epic `email-epic` retient Resend derrière `EmailSender` et un sous-domaine dédié de robusta.build. Cette story ne livre aucun code de l'API : elle pose le compte, le DNS, les secrets et le plan de chauffage, que les stories suivantes consomment.

Faits au 2026-12-02 :

- DNS chez Hover (ns1 et ns2.hover.com), pas de Route53 : les enregistrements se posent à la main dans l'interface Hover.
- Fastmail reçoit le domaine racine : MX `in1-smtp` et `in2-smtp.messagingengine.com`, SPF `v=spf1 include:spf.messagingengine.com ?all`, DMARC `v=DMARC1; p=none;`. Ces trois enregistrements ne bougent pas.
- L'API tourne en recette (`api.recette.robusta.build`) et en prod (`api.robusta.build`) ; ses secrets sont en SSM Parameter Store, compte 869935097969, région eu-west-3, sous `/robusta-build-recette/…` et `/robusta-build/…`.

## Mise en place

- Compte Resend de Robusta, une clé d'API par environnement (recette, prod), à droits d'envoi seul.
- Domaine d'envoi `mail.robusta.build`, vérifié dans Resend : SPF, DKIM et le retour des rebonds posés chez Hover sur le sous-domaine, jamais sur la racine. Il sert à la recette et à la prod, séparées par leur clé.
- Expéditeur : `Nicolas <hello@mail.robusta.build>`, avec `Reply-To` vers une boîte Fastmail existante du domaine racine.
- DMARC : une politique propre au sous-domaine, en observation d'abord (`p=none`) ; durcie une fois le chauffage fini.
- Plan de chauffage : volume croissant sur quelques semaines, adresses réelles et attentives d'abord, rien d'un coup ; il vit dans la documentation, pas dans le code.
- Local : aucune clé, aucun compte ; l'envoi reste une trace dans les logs (décision de l'epic).

## Acceptance Criteria

- AC-EMAILPROVIDER-1 : Given le sous-domaine d'envoi configuré chez Hover, When Resend le vérifie, Then le domaine est marqué vérifié (SPF et DKIM valides) et un email de test envoyé depuis l'adresse d'expéditeur arrive en boîte de réception sur Gmail et sur Fastmail avec SPF, DKIM et DMARC en pass.
- AC-EMAILPROVIDER-2 : Given les enregistrements posés pour l'envoi, When on relit le domaine racine, Then les MX, le SPF et le DMARC de Fastmail sont strictement ceux d'avant et un email adressé à une boîte du domaine racine arrive toujours chez Fastmail.
- AC-EMAILPROVIDER-3 : Given la recette et la prod, When l'API de chaque environnement lit son secret, Then elle obtient sa propre clé Resend depuis SSM, et la clé de la recette ne peut pas être celle de la prod.
- AC-EMAILPROVIDER-4 : Given un clone du dépôt, When on cherche une clé Resend, Then elle n'est dans aucun fichier du dépôt, aucun `.env` commité ni aucun log de déploiement.
- AC-EMAILPROVIDER-5 : Given un développeur qui lance l'API en local, When il n'a aucune clé Resend, Then rien dans cette story ne l'oblige à en créer une.
- AC-EMAILPROVIDER-6 : Given le plan de chauffage, When un nouveau mainteneur le lit, Then il sait quel volume envoyer chaque semaine, quels signaux surveiller (rebonds, plaintes) et le seuil qui arrête la montée.
- AC-EMAILPROVIDER-7 : Given les cas limites, When ils sont rejoués, Then une propagation DNS lente laisse le domaine « pending » sans casser Fastmail ; une clé révoquée côté Resend se remplace en SSM sans redéployer le code ; un envoi avant la fin du chauffage reste borné par le plan.

## Boundaries

```
  Hover DNS ──(enregistrements posés à la main)──→ sous-domaine d'envoi [new]
  Resend ──(vérifie)──→ sous-domaine d'envoi [new]
  SSM Parameter Store ──(clé par environnement)──→ app api [modified]
```

Aucune API HTTP ni de package touchés : la story pose le compte, le DNS et deux secrets. La seule frontière nouvelle est le nom du paramètre SSM que l'app `api` lira, fixé ici et consommé par `email-sender`.

```
SSM  /robusta-build-recette/resend-api-key   SecureString   (recette)
SSM  /robusta-build/resend-api-key           SecureString   (prod)
```

L'infra Terraform (`/Users/nicolaszozol/code/robusta/infra`) est en lecture seule dans ce dépôt : le paramètre se crée à la main ou par ce dépôt-là, pas ici.

## Documentation updates

- create le plan de chauffage et la liste des enregistrements DNS dans `apps/api/README.md` — why : un mainteneur doit retrouver quoi poser chez Hover et quel volume envoyer.
- change le nom du paramètre SSM de la clé dans `apps/api/deploy/env/recette.env` et `prod.env` et leur commentaire — why : le déploiement lit la clé comme il lit celle de Postgres, `email-sender` en dépend.
- change `root.archi.md` — why : le fournisseur d'envoi et le sous-domaine entrent dans l'architecture.

## Dependencies

- Aucune : cette story est la première de l'epic ; `email-sender` en dépend.
