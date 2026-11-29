import { describe, expect, it } from 'vitest'
import { PLAN_KEYS, type PlanKey } from '../plans'
import { implausible } from '../invoicing'
import { discountedNetCents, netCents } from '../usage'
import { AUSTRIAN_VAT_RATE, type TaxTreatment } from '../../tax/treatment'
import type { BillingAdapters, BillingCustomer, InvoicingPort } from '../ports'

/**
 * What an accounting system has to do, as a test suite anybody can point at
 * their implementation.
 *
 * The real adapters live in the private cloud build; this repository has the
 * contract (../ports.ts) and a fake. Between the two sat an assumption nobody
 * had written down: every database test in run.cloud.db.test.ts believes the
 * fake, and the first time the promise is checked against Odoo would
 * otherwise be the first invoice a customer receives.
 *
 * So the promise is a suite, and it runs twice: here against the fake, and in
 * the private build against staging. Only relative imports, so that build needs
 * one alias rather than two.
 */

export type ConformanceTarget = {
  /** Named in every test title: 'the fake', 'Odoo staging'. */
  name: string
  adapters: BillingAdapters
  /**
   * A reference that has never been used there before.
   *
   * Against a staging system the suite runs again next week, and a fixed
   * reference would find last week's invoice -- proving an idempotence that was
   * never exercised.
   */
  ref: (suffix: string) => string
  /** A customer the system accepts. The suite sets country and VAT id itself. */
  customer: (overrides?: Partial<BillingCustomer>) => BillingCustomer
  /**
   * Settles an invoice in full the way a customer's payment would, through the
   * system's own tooling -- the port has no way to pay, by design. Without it
   * the suite cannot see an invoice turn paid and skips that case.
   */
  settle?: (invoiceId: string) => Promise<void>
  /** Cancels an invoice there, as an accountant would. Skipped without it. */
  cancel?: (invoiceId: string) => Promise<void>
  /** An accounting system does not render a PDF in a millisecond; a fake does. */
  documentTimeoutMs?: number
  /** What this target can do. What it cannot is skipped, never faked green. */
  can?: { documents?: boolean }
  cleanup?: () => Promise<void>
}

/**
 * One statement per method of each port.
 *
 * A method added to ports.ts without a sentence here is a compile error in the
 * lint job -- which is the only check that can hold for a contract whose other
 * implementation this repository never sees.
 */
const COVERED: {
  invoicing: Record<keyof InvoicingPort, string>
} = {
  invoicing: {
    planPrice: 'answers in whole cents for every plan',
    upsertCustomer: 'returns the same reference for the same workspace',
    findInvoice: 'finds what issueInvoice issued, and nothing else',
    issueInvoice: 'computes net, tax and gross the way the run expects',
    invoiceDocument: 'is null until there is a document, then a PDF',
    invoiceStatus: 'reports a new invoice as open and leaves unknown ones out',
  },
}

const AT = { country: 'AT', vatId: null }
const DE = { country: 'DE', vatId: 'DE123456789' }
const CH = { country: 'CH', vatId: null }

/** What may actually be invoiced: `hold` stops the run before it gets here. */
type Billable = Exclude<TaxTreatment, { kind: 'hold' }>

const domestic: Billable = { kind: 'domestic', country: 'AT', rate: AUSTRIAN_VAT_RATE }
const reverseCharge: Billable = { kind: 'reverse_charge', country: 'DE' }
const exported: Billable = { kind: 'export', country: 'CH' }

/** The quantities the run actually produces: whole, fractional and tiny. */
const AMOUNTS: [quantity: number, unitNetCents: number][] = [
  [1, 500],
  [1.52, 500],
  [0.03, 500],
  [31, 100],
  [2.5, 333],
]

/**
 * Lines a voucher discounts: [quantity, unit price, percent]. The invoice has to
 * show the discount on the line and arrive at the run's own amount -- a system
 * that rounds per unit, or drops the discount, sends out an invoice the period
 * does not match, and `implausible` only notices after it was sent.
 */
const DISCOUNTS: [quantity: number, unitNetCents: number, percent: number][] = [
  [1, 500, 20],
  [1.52, 500, 20],
  [0.03, 500, 50],
  [2.5, 333, 15],
  // 1.15 × 100 is 114.99999999999999 as a float; half of it is exactly 57.5.
  [1.15, 100, 50],
  [31, 100, 99],
]

export function describeBillingAdapters(target: ConformanceTarget): void {
  const { adapters, ref, customer } = target
  const can = { documents: true, ...target.can }
  const line = (quantity: number, unitNetCents: number, plan: PlanKey = 'per_user') => ({
    description: `GoodWorkshop — conformance, ${quantity} × ${unitNetCents}`,
    quantity,
    unitNetCents,
    plan,
  })

  describe(`${target.name} as an accounting system`, () => {
    it(COVERED.invoicing.planPrice, async () => {
      for (const plan of PLAN_KEYS) {
        const price = await adapters.invoicing.planPrice(plan)
        // The run throws on anything else, mid-pass, after it has already
        // closed months.
        expect(Number.isInteger(price), `${plan} costs ${price}`).toBe(true)
        expect(price).toBeGreaterThanOrEqual(0)
        expect(await adapters.invoicing.planPrice(plan)).toBe(price)
      }
    })

    it(COVERED.invoicing.upsertCustomer, async () => {
      const one = customer(AT)
      const first = await adapters.invoicing.upsertCustomer(one)
      expect(first).toBeTruthy()
      const again = await adapters.invoicing.upsertCustomer({ ...one, customerRef: first })
      expect(again).toBe(first)
    })

    it(COVERED.invoicing.findInvoice, async () => {
      // Null rather than a throw: invoicePeriods asks this about every period
      // it is about to invoice, and most of them have never been invoiced.
      expect(await adapters.invoicing.findInvoice(ref('never-issued'))).toBeNull()
    })

    it('finds the invoice it already issued under that reference', async () => {
      const reference = ref('idempotent')
      const customerRef = await adapters.invoicing.upsertCustomer(customer(AT))
      const issued = await adapters.invoicing.issueInvoice({
        customerRef,
        ref: reference,
        lines: [line(1, 500)],
        tax: domestic,
        dueOn: new Date(Date.now() + 14 * 86_400_000),
        locale: 'de',
      })

      const found = await adapters.invoicing.findInvoice(reference)
      expect(found).not.toBeNull()
      expect(found).toMatchObject({
        id: issued.id,
        number: issued.number,
        netCents: issued.netCents,
        taxCents: issued.taxCents,
        grossCents: issued.grossCents,
      })
    })

    it('never issues a second invoice under a reference it already used', async () => {
      const reference = ref('twice')
      const customerRef = await adapters.invoicing.upsertCustomer(customer(AT))
      const input = {
        customerRef,
        ref: reference,
        lines: [line(1, 500)],
        tax: domestic,
        dueOn: new Date(Date.now() + 14 * 86_400_000),
        locale: 'de' as const,
      }
      const first = await adapters.invoicing.issueInvoice(input)

      // Either answer is safe. A second invoice number is not: the customer
      // would be asked to pay twice, and the customer would have two documents for one month.
      let second: { number: string } | null = null
      try {
        second = await adapters.invoicing.issueInvoice(input)
      } catch {
        second = null
      }
      if (second) expect(second.number).toBe(first.number)
      expect((await adapters.invoicing.findInvoice(reference))!.number).toBe(first.number)
    })

    it.each(AMOUNTS)(
      `${COVERED.invoicing.issueInvoice}: %s × %i cents`,
      async (quantity, unitNetCents) => {
        const customerRef = await adapters.invoicing.upsertCustomer(customer(AT))
        const invoice = await adapters.invoicing.issueInvoice({
          customerRef,
          ref: ref(`amount-${quantity}-${unitNetCents}`),
          lines: [line(quantity, unitNetCents)],
          tax: domestic,
          dueOn: new Date(Date.now() + 14 * 86_400_000),
          locale: 'de',
        })

        const expected = netCents(quantity, unitNetCents)
        // Asked with the run's own check rather than a second set of rounding
        // rules: what matters is that the production path would let it through.
        expect(
          implausible(
            { net_cents: expected, tax_kind: 'domestic', tax_rate: AUSTRIAN_VAT_RATE },
            invoice,
          ),
        ).toBeNull()
      },
    )

    it.each(DISCOUNTS)(
      `${COVERED.invoicing.issueInvoice}: %s × %i cents less %i %%`,
      async (quantity, unitNetCents, percent) => {
        const customerRef = await adapters.invoicing.upsertCustomer(customer(AT))
        const invoice = await adapters.invoicing.issueInvoice({
          customerRef,
          ref: ref(`discount-${quantity}-${unitNetCents}-${percent}`),
          lines: [{ ...line(quantity, unitNetCents), discountPercent: percent }],
          tax: domestic,
          dueOn: new Date(Date.now() + 14 * 86_400_000),
          locale: 'de',
        })

        const expected = discountedNetCents(quantity, unitNetCents, percent)
        expect(
          implausible(
            { net_cents: expected, tax_kind: 'domestic', tax_rate: AUSTRIAN_VAT_RATE },
            invoice,
          ),
        ).toBeNull()
      },
    )

    it.each([
      ['domestic', domestic, AT, AUSTRIAN_VAT_RATE],
      ['reverse charge', reverseCharge, DE, 0],
      ['export', exported, CH, 0],
    ] as const)('applies %s the way the run computed it', async (name, tax, where, rate) => {
      const customerRef = await adapters.invoicing.upsertCustomer(customer(where))
      const invoice = await adapters.invoicing.issueInvoice({
        customerRef,
        ref: ref(`tax-${name.replace(/\s/g, '-')}`),
        lines: [line(2, 500)],
        tax,
        dueOn: new Date(Date.now() + 14 * 86_400_000),
        locale: where === AT ? 'de' : 'en',
      })

      expect(invoice.netCents).toBe(1000)
      expect(invoice.taxCents).toBe(Math.round(1000 * rate))
      expect(invoice.grossCents).toBe(invoice.netCents + invoice.taxCents)
      expect(
        implausible({ net_cents: 1000, tax_kind: tax.kind, tax_rate: rate }, invoice),
      ).toBeNull()
      // Whether the document carries the reverse-charge sentence is not
      // visible through this port. Only a person reading the PDF can say, which
      // is what the invoice captures in the private build are for.
    })

    it.skipIf(!can.documents)(COVERED.invoicing.invoiceDocument, async () => {
      expect(await adapters.invoicing.invoiceDocument(ref('no-such-invoice'))).toBeNull()

      const customerRef = await adapters.invoicing.upsertCustomer(customer(AT))
      const invoice = await adapters.invoicing.issueInvoice({
        customerRef,
        ref: ref('document'),
        lines: [line(1, 500)],
        tax: domestic,
        dueOn: new Date(Date.now() + 14 * 86_400_000),
        locale: 'de',
      })

      const deadline = Date.now() + (target.documentTimeoutMs ?? 0)
      let document = await adapters.invoicing.invoiceDocument(invoice.id)
      while (!document && Date.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 500))
        document = await adapters.invoicing.invoiceDocument(invoice.id)
      }

      expect(document).not.toBeNull()
      expect(document!.filename).toMatch(/\.pdf$/i)
      expect(new TextDecoder().decode(document!.bytes.slice(0, 5))).toBe('%PDF-')
    })

    const issue = async (suffix: string) => {
      const customerRef = await adapters.invoicing.upsertCustomer(customer(AT))
      return adapters.invoicing.issueInvoice({
        customerRef,
        ref: ref(suffix),
        lines: [line(1, 500)],
        tax: domestic,
        dueOn: new Date(Date.now() + 14 * 86_400_000),
        locale: 'de',
      })
    }

    it('hands out a portal link the customer can open without an account', async () => {
      const invoice = await issue('pay-link')
      // Shown to the workspace admin as "pay now". A link through the login
      // form strands a customer who has no account there.
      expect(invoice.payUrl).not.toBeNull()
      expect(invoice.payUrl).toMatch(/^https?:\/\//)
      expect(invoice.payUrl).not.toMatch(/\/web\/login/)
    })

    it(COVERED.invoicing.invoiceStatus, async () => {
      const invoice = await issue('status-open')
      const unknown = ref('no-such-invoice')
      const statuses = await adapters.invoicing.invoiceStatus([invoice.id, unknown])
      // Nobody has paid yet: anything else would open a workspace for nothing.
      expect(statuses).toEqual([{ id: invoice.id, state: 'open', paidAt: null }])
      expect(await adapters.invoicing.invoiceStatus([])).toEqual([])
    })

    it.skipIf(!target.settle)('reports an invoice paid once it is settled in full', async () => {
      const invoice = await issue('status-paid')
      await target.settle!(invoice.id)
      const [status] = await adapters.invoicing.invoiceStatus([invoice.id])
      expect(status).toMatchObject({ id: invoice.id, state: 'paid' })
      expect(status!.paidAt).toBeInstanceOf(Date)
    })

    it.skipIf(!target.cancel)('reports a cancelled invoice as cancelled', async () => {
      const invoice = await issue('status-cancelled')
      await target.cancel!(invoice.id)
      const [status] = await adapters.invoicing.invoiceStatus([invoice.id])
      expect(status).toMatchObject({ id: invoice.id, state: 'cancelled', paidAt: null })
    })
  })

  if (target.cleanup) {
    describe(`${target.name} afterwards`, () => {
      it('leaves nothing behind that a person has to clear up', async () => {
        await expect(target.cleanup!()).resolves.not.toThrow()
      })
    })
  }
}
