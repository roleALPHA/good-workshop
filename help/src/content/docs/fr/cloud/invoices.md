---
title: Factures
description: Quand arrive la facture mensuelle, ce que signifie son statut et où la télécharger.
sidebar:
  order: 4
---

:::note
Cette page concerne uniquement GoodWorkshop Cloud. Seuls les admins voient les factures.
:::

GoodWorkshop Cloud facture mensuellement, à terme échu. Chaque mois donne lieu à une facture ;
toutes sont rassemblées sous **Facturation**.

## Quand arrive la facture

À la fin d'un mois civil, ce qui a été consommé pendant ce mois est facturé :

| Modèle          | Sur la facture                                                                |
| --------------- | ----------------------------------------------------------------------------- |
| Par utilisateur | les utilisateurs-mois, c'est-à-dire chaque membre actif au prorata journalier |
| Par atelier     | le nombre d'ateliers créés pendant ce mois                                    |

Le prix appliqué est celui en vigueur au début du mois facturé. Un changement de tarif qui ne
prend effet que plus tard ne modifie pas une facture en cours. Les limites de mois sont des
jours civils à Vienne, où la facture est émise.

La facture est envoyée par e-mail à l'**E-mail de facturation** et est payable sous 14 jours à
compter de sa date ; l'échéance figure sur la facture et sous **Facturation**. La facture est en
allemand si l'espace de travail a été enregistré en allemand, sinon en anglais.

:::tip
Si un mois revient à zéro euro – par exemple parce qu'un bon le couvre entièrement –, il n'y a
pas de facture pour ce mois.
:::

## Payer une facture

Tu as deux possibilités :

- **Par virement** sur le compte indiqué sur la facture, avec le numéro de facture en référence.
- **En ligne :** sous **Factures**, clique sur **Payer maintenant** à côté de la facture à
  payer. Un nouvel onglet ouvre la page de paiement de cette facture, dans le portail client de
  notre comptabilité sur `rolealpha.odoo.com`. Tu n'as pas besoin d'y avoir un compte. Selon ton
  pays, tu paies par carte, PayPal, Klarna ou prélèvement SEPA ; le paiement est traité par
  Stripe.

Dans les deux cas, le bénéficiaire est roleALPHA GmbH, qui exploite GoodWorkshop ; la facture
l'indique aussi. GoodWorkshop lui-même ne voit ni n'enregistre jamais de données de paiement.

Environ dix minutes après la comptabilisation du paiement, la facture passe à **payée**. Le délai
de comptabilisation dépend du mode de paiement :

- **Carte et PayPal :** immédiatement.
- **Prélèvement SEPA :** quelques jours ouvrés bancaires. D'ici là, la facture reste
  **à payer**.
- **Virement :** une fois arrivé et rapproché de la facture.

:::tip
Si une facture est déjà en retard, paie-la par carte ou PayPal : elle est réglée en quelques
minutes, et un espace de travail en lecture seule repart tout seul.
:::

## Télécharger une facture

1. Ouvre le menu Compte en haut à droite et choisis, sous **Administration**, l'entrée
   **Facturation**.
2. Fais défiler jusqu'à **Factures**. Chaque facture y figure avec **Mois**, **Montant** et
   **Statut**.
3. Clique sur **Télécharger la facture**. Le numéro de facture est indiqué à côté.

Tu reçois la facture sous forme de fichier, exactement telle qu'elle a été envoyée. Si
**Document à venir** est indiqué, la facture est émise mais le fichier n'est pas encore
disponible ; il apparaîtra de lui-même.

S'il n'y a encore aucune facture, il est indiqué « Pas encore de factures. » C'est normal
pendant la période d'essai et le premier mois qui suit.

## Ce que signifie le statut

| Statut              | Signification                                                                                                         |
| ------------------- | --------------------------------------------------------------------------------------------------------------------- |
| **en préparation**  | Le mois est calculé, la facture est en cours d'émission.                                                              |
| **en vérification** | La facture attend une clarification avant d'être émise – par exemple quand un numéro de TVA n'a pas pu être confirmé. |
| **à payer**         | La facture est émise et pas encore payée. À côté figurent « échéance le … » et **Payer maintenant**.                  |
| **en retard**       | L'échéance est passée sans que le paiement soit arrivé. **Payer maintenant** figure toujours à côté.                  |
| **payée**           | Terminé.                                                                                                              |

## Quand une facture est en retard

Si une facture n'est toujours pas payée à son échéance, elle passe **en retard**, et nous
envoyons un rappel de paiement aimable à l'**E-mail de facturation**. Si elle a croisé ton
paiement, tout va bien.

| Quand                                       | Ce qui se passe                                                                         |
| ------------------------------------------- | --------------------------------------------------------------------------------------- |
| à l'échéance                                | La facture passe **en retard** ; tu reçois un rappel de paiement.                       |
| 7 jours après l'échéance, toujours impayée  | L'espace de travail passe en **Lecture seule**, et tu reçois une relance avec un délai. |
| 14 jours après la relance, toujours impayée | L'accès est bloqué. L'export reste possible.                                            |

Tes contenus sont conservés dans tous les cas et restent exportables. Dès que le paiement arrive,
tout se rouvre de lui-même. Une facture que nous avons annulée n'est plus due. Les détails
figurent dans [Tarifs et facturation](/fr/cloud/pricing-and-billing/).

## Corriger les coordonnées de facturation

Tu modifies le nom de l'entreprise, l'adresse, le numéro de TVA et l'e-mail de facturation sous
**Coordonnées de facturation**, sur la même page. Une modification s'applique aux factures
suivantes.

:::caution[Entreprises d'autres pays de l'UE]
Sans numéro de TVA valide, nous ne pouvons pas t'émettre de facture hors TVA. La facturation du
mois concerné reste alors **en vérification** jusqu'à ce que le numéro soit clarifié.
:::

## Questions sur une facture

Écris-nous via **Support** dans le menu Compte et indique le mois ou le numéro de facture. Le
formulaire transmet automatiquement l'espace de travail, le rôle et la langue.

## Voir aussi

- [Tarifs et facturation](/fr/cloud/pricing-and-billing/)
- [Bons de réduction](/fr/cloud/vouchers/)
- [Support](/fr/troubleshooting/support/)
