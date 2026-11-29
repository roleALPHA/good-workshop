/**
 * Turning recorded usage into the quantity on an invoice -- pure, so the
 * arithmetic that decides what somebody pays has a test table and no database.
 *
 * Days are Vienna calendar days, because that is where the invoice is issued
 * and what a customer reading "1 March to 31 March" means.
 */

export const BILLING_TIME_ZONE = 'Europe/Vienna'

export type Interval = { memberId: string; activeFrom: Date; activeTo: Date | null }

/** The calendar day (YYYY-MM-DD) an instant falls on in Vienna. */
export function viennaDay(instant: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: BILLING_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant)
}

/** First day of a month, as YYYY-MM-01, and how many days it has. */
export function monthDays(month: string): string[] {
  const [year, mon] = month.split('-').map(Number) as [number, number]
  const count = new Date(Date.UTC(year, mon, 0)).getUTCDate()
  return Array.from(
    { length: count },
    (_, i) => `${year}-${String(mon).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`,
  )
}

/**
 * A month as YYYY-MM, however it arrives.
 *
 * `billing_period.month` is a `date`, and the driver hands that back as a Date
 * at local midnight. `String(...)` renders it as "Sat Aug 01 2026 ...", so
 * taking seven characters gives "Sat Aug" -- which is what customers read on
 * their invoice line until this existed.
 */
export function monthKey(month: string | Date): string {
  if (typeof month === 'string') return month.slice(0, 7)
  // Read in local time, because local midnight is where the date landed.
  return `${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, '0')}`
}

/** The language an invoice is rendered in. Everything that is not German is English. */
export type InvoiceLocale = 'de' | 'en'

/**
 * The stored language, reduced to the two an invoice is rendered in.
 *
 * Mails exist in all four; the accounting system is given German for German
 * customers and English for everybody else.
 */
export function invoiceLocaleOf(locale: string | null | undefined): InvoiceLocale {
  return locale === 'de' ? 'de' : 'en'
}

const MONTHS: Record<InvoiceLocale, readonly string[]> = {
  // Jänner, not Januar: the invoice is issued in Austria.
  de: [
    'Jänner',
    'Februar',
    'März',
    'April',
    'Mai',
    'Juni',
    'Juli',
    'August',
    'September',
    'Oktober',
    'November',
    'Dezember',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
}

const UNITS: Record<InvoiceLocale, Record<'user_month' | 'workshop', string>> = {
  de: { user_month: 'Benutzer-Monate', workshop: 'angelegte Workshops' },
  en: { user_month: 'user-months', workshop: 'workshops created' },
}

const VOUCHER: Record<InvoiceLocale, string> = { de: 'Gutschein', en: 'voucher' }

/**
 * What one line of the invoice says.
 *
 * It replaces the article's name in the accounting system, so it has to stand
 * on its own: what was used, and for which month. It read "GoodWorkshop
 * per_user Sat Aug" -- a key written for code, and a weekday where the month
 * belonged.
 *
 * A discounted line names the voucher it comes from; the percentage itself is
 * the accounting system's discount column, not part of the text.
 */
export function invoiceLine(
  unit: 'user_month' | 'workshop',
  month: string | Date,
  locale: InvoiceLocale,
  voucherCode?: string | null,
): string {
  const [year, mon] = monthKey(month).split('-') as [string, string]
  const line = `GoodWorkshop — ${UNITS[locale][unit]}, ${MONTHS[locale][Number(mon) - 1]} ${year}`
  return voucherCode ? `${line} — ${VOUCHER[locale]} ${voucherCode}` : line
}

/** The month before the one an instant falls in, in Vienna: YYYY-MM-01. */
export function previousMonth(instant: Date): string {
  const [year, mon] = viennaDay(instant).split('-').map(Number) as [number, number]
  const prev = mon === 1 ? { y: year - 1, m: 12 } : { y: year, m: mon - 1 }
  return `${prev.y}-${String(prev.m).padStart(2, '0')}-01`
}

/**
 * Member-months: every member counts for each day of the month on which they
 * were active at any moment, divided by the days of the month.
 *
 * A day counts once per member however often they were switched on and off.
 * Days before `billableFrom` (the end of a trial) are not counted.
 */
export function memberMonths(
  intervals: Interval[],
  month: string,
  options: { billableFrom?: Date | null; until?: Date } = {},
): number {
  const days = monthDays(month)
  const firstBillable = options.billableFrom ? viennaDay(options.billableFrom) : null
  const counted = new Set<string>()

  for (const interval of intervals) {
    const from = viennaDay(interval.activeFrom)
    const to = viennaDay(interval.activeTo ?? options.until ?? new Date())
    for (const day of days) {
      if (day < from || day > to) continue
      if (firstBillable && day < firstBillable) continue
      counted.add(`${interval.memberId}:${day}`)
    }
  }

  return Math.round((counted.size / days.length) * 100) / 100
}

/** Net amount for a quantity, rounded to the cent. */
export function netCents(quantity: number, unitNetCents: number): number {
  return Math.round(quantity * unitNetCents)
}

/**
 * Net amount after a voucher's discount, rounded once to the cent.
 *
 * The accounting system computes a discounted line as quantity × price ×
 * (1 − discount) and rounds the result, so this rounds once as well -- but not
 * on a product that has already drifted: 1.15 × 100 is 114.99999999999999, and
 * half of that rounds to 57 where the invoice says 58. The amount is taken in
 * hundredths of a cent first, which is exact for every quantity the run
 * produces (two decimals) and integer prices; the rest is integer arithmetic.
 */
export function discountedNetCents(
  quantity: number,
  unitNetCents: number,
  percent: number | null,
): number {
  if (!percent) return netCents(quantity, unitNetCents)
  const hundredths = Math.round(quantity * unitNetCents * 100)
  return Math.round((hundredths * (100 - percent)) / 10_000)
}

/** The reference that identifies one tenant's month everywhere: GW-<tenant>-YYYY-MM. */
export function invoiceRef(tenantId: string, month: string): string {
  return `GW-${tenantId.replace(/-/g, '').slice(0, 12).toUpperCase()}-${month.slice(0, 7)}`
}

/**
 * Days between an invoice and the day it is due: 14 days net (AGB § 5.2).
 *
 * The customer pays the invoice themselves -- by transfer or online through the
 * accounting system's portal -- so the term has to leave time for a transfer to
 * arrive, not just for a card to be charged.
 */
export const PAYMENT_TERM_DAYS = 14

/**
 * Days an invoice may be overdue before the workspace turns read-only and the
 * reminder § 5.4 asks for goes out. The friendly reminder on the due date comes
 * first; a transfer sent on the last day is still on its way.
 */
export const OVERDUE_LOCK_DAYS = 7

/**
 * Days between the reminder and the workspace being blocked (AGB § 5.4).
 *
 * The terms allow the block "after an unsuccessful reminder", so there has to
 * be a reminder and it has to have had time to work. Two weeks: long enough for
 * somebody to come back from holiday and pay an invoice, short enough that a
 * workspace nobody pays for does not run for another month.
 */
export const DUNNING_GRACE_DAYS = 14

export function blockAfter(dunnedAt: Date): Date {
  return new Date(dunnedAt.getTime() + DUNNING_GRACE_DAYS * 86_400_000)
}
