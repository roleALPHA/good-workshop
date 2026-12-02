---
title: Rechnungen
description: Wann die monatliche Rechnung kommt, was ihr Status bedeutet und wo du sie herunterlädst.
sidebar:
  order: 4
---

:::note
Diese Seite gilt nur für die GoodWorkshop Cloud. Rechnungen sehen nur Admins.
:::

Die GoodWorkshop Cloud rechnet monatlich ab, im Nachhinein. Für jeden Monat gibt es eine
Rechnung; alle liegen gesammelt unter **Abrechnung**.

## Wann die Rechnung kommt

Nach dem Ende eines Kalendermonats wird abgerechnet, was in diesem Monat angefallen ist:

| Modell       | Auf der Rechnung                                                  |
| ------------ | ----------------------------------------------------------------- |
| Pro Nutzer   | die Nutzer-Monate, also jedes aktive Mitglied tagesgenau anteilig |
| Pro Workshop | die Zahl der Workshops, die in diesem Monat angelegt wurden       |

Es gilt der Preis, der zu Beginn des abgerechneten Monats gegolten hat. Eine Preisänderung, die
erst später wirksam wird, ändert an einer laufenden Rechnung nichts. Monatsgrenzen sind
Kalendertage in Wien, wo die Rechnung ausgestellt wird.

Die Rechnung kommt per Mail an die **Rechnungs-E-Mail** und ist innerhalb von 14 Tagen ab dem
Rechnungsdatum zu bezahlen; das Fälligkeitsdatum steht auf der Rechnung und unter
**Abrechnung**. Die Rechnung ist auf Deutsch, wenn der Workspace auf Deutsch registriert wurde,
sonst auf Englisch.

:::tip
Ergibt ein Monat null Euro – etwa weil ein Gutschein ihn vollständig abdeckt –, gibt es für ihn
keine Rechnung.
:::

## Eine Rechnung bezahlen

Du hast zwei Wege:

- **Per Überweisung** auf das Konto, das auf der Rechnung steht, mit der Rechnungsnummer als
  Verwendungszweck.
- **Online:** Klick unter **Rechnungen** neben der offenen Rechnung auf **Jetzt bezahlen**. In
  einem neuen Tab öffnet sich die Zahlungsseite für genau diese Rechnung, im Kundenportal unserer
  Buchhaltung unter `rolealpha.odoo.com`. Ein Konto brauchst du dort nicht. Je nach Land zahlst
  du mit Karte, PayPal, Klarna oder SEPA-Lastschrift; die Zahlung wickelt Stripe ab.

Empfängerin ist in beiden Fällen die roleALPHA GmbH, die GoodWorkshop betreibt; so steht es auch
auf der Rechnung. GoodWorkshop selbst sieht und speichert nie Zahlungsdaten.

Etwa zehn Minuten, nachdem die Zahlung verbucht ist, steht die Rechnung auf **bezahlt**. Wie
lange das Verbuchen dauert, hängt vom Weg ab:

- **Karte und PayPal:** sofort.
- **SEPA-Lastschrift:** einige Bankarbeitstage. Bis dahin steht die Rechnung weiter auf
  **offen**.
- **Überweisung:** sobald sie bei uns eingegangen und der Rechnung zugeordnet ist.

:::tip
Ist eine Rechnung schon überfällig, zahl sie am besten mit Karte oder PayPal: Dann ist sie in
wenigen Minuten erledigt, und ein schreibgeschützter Workspace läuft von selbst weiter.
:::

## Eine Rechnung herunterladen

1. Öffne oben rechts das Kontomenü und wähle unter **Verwaltung** den Eintrag **Abrechnung**.
2. Scroll zu **Rechnungen**. Dort steht jede Rechnung mit **Monat**, **Betrag** und
   **Status**.
3. Klick auf **Rechnung herunterladen**. Daneben steht die Rechnungsnummer.

Du bekommst die Rechnung als Datei, genau so, wie sie verschickt wurde. Steht dort
**Beleg folgt**, ist die Rechnung gestellt, aber die Datei liegt noch nicht vor; sie erscheint
von selbst.

Gibt es noch keine Rechnung, steht dort „Noch keine Rechnungen.“ Das ist während der
Testphase und im ersten Monat danach normal.

## Was der Status bedeutet

| Status              | Bedeutung                                                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| **in Vorbereitung** | Der Monat ist berechnet, die Rechnung wird gerade ausgestellt.                                                           |
| **in Prüfung**      | Die Rechnung wartet auf eine Klärung, bevor sie gestellt wird – etwa wenn eine UID-Nummer nicht bestätigt werden konnte. |
| **offen**           | Die Rechnung ist ausgestellt und noch nicht bezahlt. Daneben stehen „fällig am …“ und **Jetzt bezahlen**.                |
| **überfällig**      | Das Fälligkeitsdatum ist verstrichen, ohne dass die Zahlung eingegangen ist. **Jetzt bezahlen** steht weiterhin daneben. |
| **bezahlt**         | Erledigt.                                                                                                                |

## Wenn eine Rechnung überfällig ist

Ist eine Rechnung am Fälligkeitstag noch nicht bezahlt, steht sie auf **überfällig**, und wir
schicken eine freundliche Zahlungserinnerung an die **Rechnungs-E-Mail**. Hat sie sich mit deiner
Zahlung gekreuzt, ist alles in Ordnung.

| Wann                                     | Was passiert                                                                     |
| ---------------------------------------- | -------------------------------------------------------------------------------- |
| am Fälligkeitstag                        | Die Rechnung wird **überfällig**; du bekommst eine Zahlungserinnerung.           |
| 7 Tage nach Fälligkeit, noch unbezahlt   | Der Workspace wird **Schreibgeschützt**, und du bekommst eine Mahnung mit Frist. |
| 14 Tage nach der Mahnung, noch unbezahlt | Der Zugang wird gesperrt. Exportieren geht weiterhin.                            |

Deine Inhalte bleiben in jedem Fall erhalten und lassen sich exportieren. Sobald die Zahlung
eingeht, geht alles von selbst wieder auf. Eine Rechnung, die wir storniert haben, schuldest du
nicht mehr. Die Einzelheiten stehen unter [Preise und Abrechnung](/de/cloud/pricing-and-billing/).

## Rechnungsdaten korrigieren

Firmenname, Adresse, UID-Nummer und Rechnungs-E-Mail änderst du unter **Rechnungsdaten** auf
derselben Seite. Eine Änderung gilt für die nächsten Rechnungen.

:::caution[Unternehmen in anderen EU-Ländern]
Ohne gültige UID-Nummer können wir dir keine Rechnung ohne Umsatzsteuer ausstellen. Die
Abrechnung des betroffenen Monats bleibt dann **in Prüfung**, bis die Nummer geklärt ist.
:::

## Fragen zu einer Rechnung

Schreib uns über **Support** im Kontomenü und nenne den Monat oder die Rechnungsnummer.
Workspace, Rolle und Sprache schickt das Formular von selbst mit.

## Siehe auch

- [Preise und Abrechnung](/de/cloud/pricing-and-billing/)
- [Gutscheine](/de/cloud/vouchers/)
- [Support](/de/troubleshooting/support/)
