import type { PlanKey } from '@/cloud/billing/plans'
import type { InvoiceLocale } from '@/cloud/billing/usage'
import type { TaxTreatment } from '@/cloud/tax/treatment'

/**
 * What billing needs from the outside world, and nothing about how.
 *
 * Accounting (Odoo) does both halves: it issues and sends the invoice, and it
 * takes the payment -- by bank transfer, or online through its customer portal
 * and whichever payment provider is set up there. We never hold a payment
 * method and never collect; we hand the customer the portal link and read back
 * whether the invoice is paid. The implementation lives in the private
 * repository; this repository has the contract, a fake for tests
 * (./adapters/fake.ts) and an implementation that refuses everything
 * (./adapters/unavailable.ts), which is what a build without the private
 * adapters gets -- so it cannot bill by accident.
 */

export type BillingCustomer = {
  tenantId: string
  customerRef: string | null
  customerType: 'business'
  name: string
  email: string
  street: string
  postalCode: string
  city: string
  country: string
  vatId: string | null
  /** The language their documents are written in, so the accounting system renders them in it. */
  locale: InvoiceLocale
}

export type InvoiceLine = {
  description: string
  quantity: number
  unitNetCents: number
  /**
   * Which plan the line bills. The accounting adapter picks its article from
   * this, never from the description -- a reworded line must not change what
   * gets invoiced.
   */
  plan: PlanKey
  /**
   * A voucher's discount in whole percent, 1 to 99, shown on the line.
   *
   * The line then comes to `discountedNetCents(quantity, unitNetCents,
   * discountPercent)`: quantity × price × (1 − discount), rounded once. A full
   * discount never gets here -- a month that costs nothing is not invoiced.
   */
  discountPercent?: number
}

export type IssuedInvoice = {
  id: string
  number: string
  netCents: number
  taxCents: number
  grossCents: number
  /**
   * The accounting system's portal page for this invoice, where the customer
   * views and pays it without an account: absolute, carrying its access token,
   * never routed through a login. Null when the system has none.
   */
  payUrl: string | null
}

/**
 * Where an invoice stands in the accounting system.
 *
 * `paid` only when the whole amount is in: settled there (a transfer after the
 * bank reconciliation), or covered in full by completed online payments. A
 * payment that is merely on its way -- "in payment" without a completed
 * transaction -- is still `open`. `cancelled` is an invoice that was cancelled or
 * reversed there; the run holds it for an operator instead of guessing.
 */
export type InvoiceStatus = {
  id: string
  state: 'open' | 'paid' | 'cancelled'
  paidAt: Date | null
}

export type InvoicingPort = {
  /**
   * What the article for a plan costs there, net, in cents.
   *
   * The accounting system owns the price: it has to carry it for the invoice
   * anyway, and a second copy in the code is the copy that goes stale.
   */
  planPrice(plan: PlanKey): Promise<number>
  /** Creates or updates the customer; returns the accounting system's id for it. */
  upsertCustomer(customer: BillingCustomer): Promise<string>
  /** The invoice already issued under this reference, if any -- what makes a repeated run safe. */
  findInvoice(ref: string): Promise<IssuedInvoice | null>
  /** Creates, posts and sends the invoice. The accounting system computes the tax. */
  issueInvoice(input: {
    customerRef: string
    ref: string
    lines: InvoiceLine[]
    tax: Exclude<TaxTreatment, { kind: 'hold' }>
    /** Stated on the invoice: the day payment is due. */
    dueOn: Date
    /**
     * The language the invoice is written in: the one the customer registered
     * in, reduced to the two the accounting system renders.
     */
    locale: InvoiceLocale
  }): Promise<IssuedInvoice>
  /**
   * The invoice as it was sent, for the customer to download later. Null when
   * the accounting system has no document for it (yet).
   */
  invoiceDocument(invoiceId: string): Promise<{ filename: string; bytes: Uint8Array } | null>
  /**
   * Where each of these invoices stands. Invoices the accounting system does
   * not know are left out, so a missing entry is not mistaken for a payment.
   */
  invoiceStatus(invoiceIds: string[]): Promise<InvoiceStatus[]>
}

export type BillingAdapters = { invoicing: InvoicingPort }

/**
 * What `@gw/billing-adapters` is, as a type -- the module, not the adapters.
 *
 * The private build's module is bound to this, which is what makes a flag added
 * here a type error over there rather than a missing export discovered by an
 * image build.
 */
export type BillingAdaptersModule = {
  /** The accounting system is reachable with a key: what the billing worker asks. */
  readonly configured: boolean
  readonly adapters: BillingAdapters
}

export class BillingUnavailableError extends Error {
  constructor() {
    super(
      'No billing adapters in this build. The accounting adapter comes from the private ' +
        'cloud build; a public build cannot issue invoices or read payments.',
    )
    this.name = 'BillingUnavailableError'
  }
}
