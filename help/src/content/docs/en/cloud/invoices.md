---
title: Invoices
description: When the monthly invoice comes, what its status means and where to download it.
sidebar:
  order: 4
---

:::note
This page applies only to GoodWorkshop Cloud. Only admins see invoices.
:::

GoodWorkshop Cloud bills monthly, in arrears. There is one invoice for each month; all of them
are gathered under **Billing**.

## When the invoice comes

After the end of a calendar month, whatever accrued in that month is billed:

| Model        | On the invoice                                                    |
| ------------ | ----------------------------------------------------------------- |
| Per user     | the user-months, that is, every active member pro rata to the day |
| Per workshop | the number of workshops created in that month                     |

The price that applied at the start of the billed month is used. A price change that only takes
effect later doesn't change an invoice in progress. Month boundaries are calendar days in Vienna,
where the invoice is issued.

The invoice is sent by e-mail to the **Billing e-mail** and is payable within 14 days of the
invoice date; the due date is on the invoice and under **Billing**. The invoice is in German if
the workspace was registered in German, otherwise in English.

:::tip
If a month comes to zero euros – for example because a voucher covers it completely – there is no
invoice for it.
:::

## Pay an invoice

There are two ways:

- **By bank transfer** to the account named on the invoice, with the invoice number as the
  payment reference.
- **Online:** under **Invoices**, click **Pay now** next to the open invoice. A new tab opens
  the payment page for that one invoice, in our accounting system's customer portal at
  `rolealpha.odoo.com`. You don't need an account there. Depending on your country, you pay by
  card, PayPal, Klarna or SEPA direct debit; Stripe processes the payment.

Either way, the payee is roleALPHA GmbH, which runs GoodWorkshop; the invoice says so too.
GoodWorkshop itself never sees or stores payment details.

About ten minutes after the payment has been booked, the invoice shows as **paid**. How long
booking takes depends on how you pay:

- **Card and PayPal:** right away.
- **SEPA direct debit:** a few banking days. Until then the invoice stays **open**.
- **Bank transfer:** once it has arrived and been matched to the invoice.

:::tip
If an invoice is already overdue, pay it by card or PayPal: it is settled within minutes, and a
read-only workspace carries on by itself.
:::

## Download an invoice

1. Open the account menu at the top right and choose **Billing** under **Administration**.
2. Scroll to **Invoices**. Every invoice is listed there with **Month**, **Amount** and
   **Status**.
3. Click **Download invoice**. The invoice number is next to it.

You get the invoice as a file, exactly as it was sent. If it says **Document to follow**, the
invoice has been issued but the file isn't available yet; it appears by itself.

If there is no invoice yet, it says “No invoices yet.” That's normal during the trial and in the
first month after it.

## What the status means

| Status             | Meaning                                                                                                                         |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| **being prepared** | The month has been calculated, and the invoice is being issued.                                                                 |
| **under review**   | The invoice is waiting for something to be clarified before it is issued – for example when a VAT number couldn't be confirmed. |
| **open**           | The invoice has been issued and isn't paid yet. Next to it are “due …” and **Pay now**.                                         |
| **overdue**        | The due date has passed without the payment arriving. **Pay now** is still next to it.                                          |
| **paid**           | Done.                                                                                                                           |

## When an invoice is overdue

If an invoice is still unpaid on its due date, it shows as **overdue**, and we send a friendly
payment reminder to the **Billing e-mail**. If it crossed with your payment, all is well.

| When                                           | What happens                                                                        |
| ---------------------------------------------- | ----------------------------------------------------------------------------------- |
| on the due date                                | The invoice becomes **overdue**; you get a payment reminder.                        |
| 7 days after the due date, still unpaid        | The workspace becomes **Read-only**, and you get an overdue notice with a deadline. |
| 14 days after the overdue notice, still unpaid | Access is blocked. Exporting still works.                                           |

Your content is kept in any case and can be exported. As soon as the payment arrives, everything
opens again by itself. An invoice we have cancelled is no longer owed. The details are under
[Pricing and billing](/en/cloud/pricing-and-billing/).

## Correct billing details

You change the company name, address, VAT number and billing e-mail under **Billing details** on
the same page. A change applies to the next invoices.

:::caution[Businesses in other EU countries]
Without a valid VAT number we can't issue you an invoice without VAT. Billing for the affected
month then stays **under review** until the number is cleared up.
:::

## Questions about an invoice

Write to us via **Support** in the account menu and give the month or the invoice number. The
form sends your workspace, role and language along by itself.

## See also

- [Pricing and billing](/en/cloud/pricing-and-billing/)
- [Vouchers](/en/cloud/vouchers/)
- [Support](/en/troubleshooting/support/)
