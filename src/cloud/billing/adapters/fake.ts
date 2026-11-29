import { randomUUID } from 'node:crypto'
import type { BillingAdapters, InvoiceStatus, IssuedInvoice } from '../ports'
import { discountedNetCents } from '../usage'

/**
 * In-memory accounting, for tests. Records every call so a test can say what
 * was sent where, and lets a test say where an invoice stands -- paid by
 * transfer, paid online, still open or cancelled -- the way the accounting
 * system would report it.
 *
 * Held to the same contract as the real adapters by
 * ../conformance/fake.test.ts -- a double that drifts from the contract makes
 * every test that believes it agree with nothing.
 */
export function fakeAdapters(
  options: {
    /** What accounting says a plan costs, when a test is about a price change. */
    planPrices?: Partial<Record<'per_user' | 'per_workshop', number>>
  } = {},
) {
  const customers = new Map<string, string>()
  const invoices = new Map<string, IssuedInvoice & { lines: unknown; tax: unknown }>()
  const statuses = new Map<string, Omit<InvoiceStatus, 'id'>>()
  // Unique across fakes: the run asks about every open invoice in the
  // database, and two tests' fakes must not answer for each other's.
  const prefix = randomUUID().slice(0, 8)

  const prices = new Map<string, number>([
    ['per_user', options.planPrices?.per_user ?? 500],
    ['per_workshop', options.planPrices?.per_workshop ?? 100],
  ])

  const adapters: BillingAdapters = {
    invoicing: {
      async planPrice(plan) {
        const price = prices.get(plan)
        if (price === undefined) throw new Error(`no article for ${plan}`)
        return price
      },
      async upsertCustomer(customer) {
        const ref = customers.get(customer.tenantId) ?? `partner-${customers.size + 1}`
        customers.set(customer.tenantId, ref)
        return ref
      },
      async findInvoice(ref) {
        return invoices.get(ref) ?? null
      },
      async issueInvoice({ ref, lines, tax }) {
        // An accounting system posts one document per reference. Without this
        // the double allowed what the real one must never do -- a second
        // invoice number for a month that already has one -- and the
        // conformance suite is where that showed.
        const already = invoices.get(ref)
        if (already) return already
        for (const line of lines) {
          const percent = line.discountPercent
          // The contract says 1 to 99. A full discount reaching an invoice is a
          // bug in the run, and a double that accepts it would hide it.
          if (
            percent !== undefined &&
            !(Number.isInteger(percent) && percent >= 1 && percent <= 99)
          )
            throw new Error(`discount of ${percent} % is not an invoice line`)
        }
        const net = lines.reduce(
          (sum, line) =>
            sum +
            discountedNetCents(line.quantity, line.unitNetCents, line.discountPercent ?? null),
          0,
        )
        const rate = tax.kind === 'domestic' ? tax.rate : 0
        const taxCents = Math.round(net * rate)
        const invoice = {
          id: `move-${prefix}-${invoices.size + 1}`,
          number: `INV/2026/${String(invoices.size + 1).padStart(4, '0')}`,
          netCents: net,
          taxCents,
          grossCents: net + taxCents,
          payUrl: `https://accounting.example.test/my/invoices/${invoices.size + 1}?access_token=t${invoices.size + 1}`,
          lines,
          tax,
        }
        invoices.set(ref, invoice)
        statuses.set(invoice.id, { state: 'open', paidAt: null })
        return invoice
      },
      async invoiceDocument(invoiceId) {
        if (![...invoices.values()].some((invoice) => invoice.id === invoiceId)) return null
        return {
          filename: `${invoiceId}.pdf`,
          // Enough of a PDF that a test can tell it apart from nothing.
          bytes: new TextEncoder().encode(`%PDF-1.4 ${invoiceId}`),
        }
      },
      async invoiceStatus(invoiceIds) {
        return invoiceIds.flatMap((id) => {
          const status = statuses.get(id)
          return status ? [{ id, ...status }] : []
        })
      },
    },
  }

  return {
    adapters,
    prices,
    customers,
    invoices,
    statuses,
    /** What the accounting system reports for an invoice from now on. */
    setInvoiceState: (invoiceId: string, state: InvoiceStatus['state'], paidAt?: Date) => {
      if (!statuses.has(invoiceId)) throw new Error(`no invoice ${invoiceId}`)
      statuses.set(invoiceId, {
        state,
        paidAt: state === 'paid' ? (paidAt ?? new Date()) : null,
      })
    },
  }
}
