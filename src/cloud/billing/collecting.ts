import type { BillingAdapters, InvoiceStatus } from './ports'
import { blockAfter, DUNNING_GRACE_DAYS, OVERDUE_LOCK_DAYS } from './usage'
import { announce, localeOf, type Db, type RunOptions } from './context'

/**
 * Whether the money arrived, and what happens when it does not.
 *
 * We do not collect. The customer pays the invoice in the accounting system --
 * by transfer, or online through its portal -- and the accounting system is the
 * only one that knows whether they did. So every run asks it about every
 * invoice still open and moves each period by the answer: paid, cancelled, or
 * still open and now past its due date.
 *
 * Every state here is one the customer can be told about and one an operator can
 * see: invoiced, overdue, read-only, blocked, settled. The transitions are
 * separate steps rather than one, because a run interrupted between two of them
 * has to be able to pick up at the next -- and because "the invoice is overdue"
 * is a different fact from "the grace period is over".
 *
 * Nothing is declared overdue on a guess. When the accounting system cannot be
 * asked, the step stops before it reminds or locks anybody: an invoice paid
 * yesterday must not cost a customer their workspace because Odoo was down.
 *
 * A notice never fails the step. See `announce` in ./context.ts for what that
 * cost us before it was true.
 */

/** How many invoices one question to the accounting system asks about. */
const BATCH = 200

export async function syncPayments(db: Db, adapters: BillingAdapters, options: RunOptions) {
  const { rows } = await db.query(
    `select p.id, p.tenant_id, p.invoice_id, p.invoice_ref, p.status, p.due_on,
            b.billing_email, b.locale
       from billing_period p
       join billing_account b on b.tenant_id = p.tenant_id
      where p.status in ('invoiced', 'overdue') and p.invoice_id is not null
      order by p.month, p.created_at`,
  )
  if (options.mode === 'dry_run') {
    if (rows.length) options.log('billing: would ask accounting about', { invoices: rows.length })
    return
  }

  const statuses = new Map<string, InvoiceStatus>()
  try {
    for (let start = 0; start < rows.length; start += BATCH) {
      const ids = rows.slice(start, start + BATCH).map((row) => row.invoice_id as string)
      for (const status of await adapters.invoicing.invoiceStatus(ids)) {
        statuses.set(status.id, status)
      }
    }
  } catch (error) {
    options.log('billing: payment status unavailable, nothing reminded or locked', {
      error: String(error instanceof Error ? error.message : error),
    })
    return
  }

  for (const period of rows) {
    const status = statuses.get(period.invoice_id)
    if (status?.state === 'paid') {
      await markPaid(db, period, status.paidAt ?? options.now, options)
    } else if (status?.state === 'cancelled') {
      await markCancelled(db, period, options)
    } else if (
      status?.state === 'open' &&
      period.status === 'invoiced' &&
      period.due_on &&
      period.due_on <= options.now
    ) {
      await markOverdue(db, period, options)
    }
  }

  await lockOverdue(db, options)
}

type OpenPeriod = {
  id: string
  tenant_id: string
  invoice_ref: string
  status: 'invoiced' | 'overdue'
  due_on: Date | null
  billing_email: string
  locale: string
}

async function markPaid(db: Db, period: OpenPeriod, paidAt: Date, options: RunOptions) {
  const updated = await db.query(
    `update billing_period set status = 'paid', paid_at = $3, last_error = null, updated_at = now()
      where id = $1 and status = $2 returning id`,
    [period.id, period.status, paidAt],
  )
  if (!updated.rowCount) return
  // Paying is what reopens a workspace, however late the money arrives.
  await settleBlocked(db, period.tenant_id, options)
}

/**
 * Cancelled or reversed in the accounting system: somebody decided something
 * there that this run cannot see the reason for. Held for an operator, and no
 * longer a debt that keeps a workspace closed.
 */
async function markCancelled(db: Db, period: OpenPeriod, options: RunOptions) {
  const updated = await db.query(
    `update billing_period set status = 'held', hold_reason = 'invoice_cancelled', updated_at = now()
      where id = $1 and status = $2 returning id`,
    [period.id, period.status],
  )
  if (!updated.rowCount) return
  options.log('billing: invoice cancelled in accounting, held', { ref: period.invoice_ref })
  await settleBlocked(db, period.tenant_id, options)
}

/** Step one: the due date passed and the invoice is open. A friendly reminder. */
async function markOverdue(db: Db, period: OpenPeriod, options: RunOptions) {
  const updated = await db.query(
    `update billing_period set status = 'overdue', updated_at = now()
      where id = $1 and status = 'invoiced' returning id`,
    [period.id],
  )
  if (!updated.rowCount) return
  await announce(options, {
    kind: 'payment_reminder',
    to: period.billing_email,
    locale: localeOf(period.locale),
    dueOn: period.due_on!,
  })
}

/**
 * Step two: still unpaid a week after the due date. The workspace turns
 * read-only and the reminder § 5.4 asks for goes out, with the day the access
 * would close.
 *
 * Also what picks a tenant up again after an operator's grace ran out: the
 * reminder was sent then, `dunned_at` remembers it, and it is not sent twice.
 */
async function lockOverdue(db: Db, options: RunOptions) {
  const { rows } = await db.query(
    `select l.tenant_id, l.dunned_at, b.billing_email, b.locale
       from tenant_lifecycle l join billing_account b on b.tenant_id = l.tenant_id
      where l.state = 'active'
        and (l.grace_until is null or l.grace_until <= $1::timestamptz)
        and exists (select 1 from billing_period p
                     where p.tenant_id = l.tenant_id and p.status = 'overdue'
                       and p.due_on <= $1::timestamptz - make_interval(days => $2))`,
    [options.now, OVERDUE_LOCK_DAYS],
  )

  for (const tenant of rows) {
    // Locking comes before telling. The lock is what protects the business; the
    // mail is a courtesy, and a courtesy must not decide whether the lock holds.
    const locked = await db.query(
      `update tenant_lifecycle set state = 'read_only', dunned_at = coalesce(dunned_at, $2),
              updated_at = now()
        where tenant_id = $1 and state = 'active' returning dunned_at`,
      [tenant.tenant_id, options.now],
    )
    if (!locked.rowCount) continue
    const locale = localeOf(tenant.locale)
    await announce(options, {
      kind: 'read_only',
      to: tenant.billing_email,
      locale,
      reason: 'payment_overdue',
    })
    if (!tenant.dunned_at) {
      await announce(options, {
        kind: 'dunning',
        to: tenant.billing_email,
        locale,
        blockOn: blockAfter(options.now),
      })
    }
  }
}

/**
 * Step three: the reminder went unanswered, so the product closes.
 *
 * Automatic in both directions. Nobody has to decide to block a workspace whose
 * invoice is two weeks past its reminder, and nobody has to decide to reopen one
 * that has paid -- `settleBlocked` below does that from the payment itself. What
 * an operator can still do is put grace in the way, and the ladder then steps
 * over this tenant until the date passes.
 *
 * Needs no adapters: the reminder was sent on an answer from the accounting
 * system, and a payment that arrives after the block reopens the workspace the
 * moment the system can be asked again.
 */
export async function dunningTransitions(db: Db, options: RunOptions) {
  const { rows } = await db.query(
    `select l.tenant_id, b.billing_email, b.locale
       from tenant_lifecycle l join billing_account b on b.tenant_id = l.tenant_id
      where l.state = 'read_only' and l.dunned_at is not null
        and l.dunned_at <= $1::timestamptz - make_interval(days => $2)
        and (l.grace_until is null or l.grace_until <= $1::timestamptz)
        and exists (select 1 from billing_period p
                     where p.tenant_id = l.tenant_id and p.status = 'overdue')`,
    [options.now, DUNNING_GRACE_DAYS],
  )

  for (const tenant of rows) {
    const moved = await db.query(
      `update tenant_lifecycle set state = 'payment_blocked', updated_at = now()
        where tenant_id = $1 and state = 'read_only' returning tenant_id`,
      [tenant.tenant_id],
    )
    if (!moved.rowCount) continue
    await announce(options, {
      kind: 'payment_blocked',
      to: tenant.billing_email,
      locale: localeOf(tenant.locale),
    })
  }
}

/**
 * The way back, and it is the payment itself.
 *
 * Called wherever a period stops being owed. There is deliberately no operator
 * button for this one: what settles a debt is the money, not a decision.
 *
 * Only a tenant closed for an unpaid invoice comes back here: `dunned_at` is
 * what says so. A trial that ran out without confirmation is read-only for a
 * different reason, and confirming is what ends that one.
 */
async function settleBlocked(db: Db, tenantId: string, options: RunOptions) {
  // An active tenant with a reminder on record is one an operator gave grace
  // to: the debt is settled, so the reminder is cleared as well, or the next
  // overdue invoice would skip straight past it. Only a tenant that was closed
  // is told it is open again.
  const { rows } = await db.query(
    `update tenant_lifecycle l
        set state = 'active', dunned_at = null, grace_until = null, updated_at = now()
      from billing_account b, tenant_lifecycle before
      where b.tenant_id = l.tenant_id and before.tenant_id = l.tenant_id and l.tenant_id = $1
        and l.state in ('active', 'read_only', 'payment_blocked') and l.dunned_at is not null
        and not exists (select 1 from billing_period p
                         where p.tenant_id = l.tenant_id and p.status = 'overdue')
      returning before.state as was, b.billing_email, b.locale`,
    [tenantId],
  )
  const row = rows[0]
  if (!row || row.was === 'active') return
  await announce(options, {
    kind: 'unblocked',
    to: row.billing_email,
    locale: localeOf(row.locale),
  })
}
