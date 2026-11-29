'use client'

import { useMemo, useState } from 'react'
import { useFormatter, useLocale, useTranslations } from 'next-intl'
import type { PlanKey } from '@/cloud/billing/plans'
import { SIGNUP_COUNTRIES } from '@/cloud/registration/rules'
import type { BillingOverview } from '@/cloud/workspace/account'
import { Alert, card, field, primary, useAction } from './billing-ui'
import {
  cancelWorkspaceDeletionAction,
  requestCancellationAction,
  withdrawCancellationAction,
  changePlanAction,
  confirmPaidPlanAction,
  requestWorkspaceDeletionAction,
  updateBillingDetailsAction,
} from './actions'

export function PlanPanel({ overview }: { overview: BillingOverview }) {
  const t = useTranslations('admin.billing')
  const format = useFormatter()
  const [plan, setPlan] = useState(overview.nextPlan ?? overview.plan)
  const { error, pending, act } = useAction()
  // The price is read from the plan, not written into the label: otherwise it
  // has to be changed in four catalogs as well, and one of them is forgotten.
  const planLabel = (key: PlanKey) =>
    t(`plan.${key}`, {
      price:
        overview.prices[key] === null
          ? '—'
          : format.number(overview.prices[key] / 100, { style: 'currency', currency: 'EUR' }),
    })

  return (
    <section className={card} aria-labelledby="billing-plan">
      <h2 id="billing-plan" className="text-[17px] font-medium">
        {t('plan.title')}
      </h2>
      <p className="mt-1 text-[14px] text-[var(--fg-muted)]">{t('plan.hint')}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <select
          aria-label={t('plan.title')}
          value={plan}
          onChange={(e) => setPlan(e.target.value as typeof plan)}
          className="min-h-11 rounded border border-[var(--border-strong)] bg-[var(--bg)] px-2 text-[16px]"
        >
          <option value="per_user">{planLabel('per_user')}</option>
          <option value="per_workshop">{planLabel('per_workshop')}</option>
        </select>
        <button
          type="button"
          className={primary}
          disabled={pending || plan === (overview.nextPlan ?? overview.plan)}
          onClick={() => act(() => changePlanAction(plan))}
        >
          {t('plan.save')}
        </button>
      </div>
      {overview.nextPlan && (
        <p className="mt-2 text-[14px]">{t('plan.next', { plan: planLabel(overview.nextPlan) })}</p>
      )}
      <p className="mt-3 text-[14px] text-[var(--fg-muted)]">
        {t('usage.title')}:{' '}
        {overview.plan === 'per_user'
          ? t('usage.per_user', { quantity: format.number(overview.monthToDate.quantity) })
          : t('usage.per_workshop', { quantity: overview.monthToDate.quantity })}{' '}
        ·{' '}
        {t('usage.net', {
          amount: format.number(overview.monthToDate.netCents / 100, {
            style: 'currency',
            currency: 'EUR',
          }),
        })}
      </p>
      <Alert message={error} />
    </section>
  )
}

export function DetailsPanel({ overview }: { overview: BillingOverview }) {
  const t = useTranslations('admin.billing.details')
  const locale = useLocale()
  const countryName = useMemo(() => new Intl.DisplayNames([locale], { type: 'region' }), [locale])
  const { error, pending, act } = useAction()
  const [saved, setSaved] = useState(false)

  return (
    <section className={card} aria-labelledby="billing-details">
      <h2 id="billing-details" className="text-[17px] font-medium">
        {t('title')}
      </h2>
      <p className="mt-1 text-[14px] text-[var(--fg-muted)]">{t(`vat.${overview.vatStatus}`)}</p>
      <form
        className="mt-3 grid gap-3 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault()
          const raw = Object.fromEntries(new FormData(event.currentTarget).entries())
          setSaved(false)
          act(
            () => updateBillingDetailsAction(raw),
            () => setSaved(true),
          )
        }}
      >
        {(
          [
            ['companyName', overview.companyName, 'organization'],
            ['billingEmail', overview.billingEmail, 'email'],
            ['street', overview.street, 'street-address'],
            ['postalCode', overview.postalCode, 'postal-code'],
            ['city', overview.city, 'address-level2'],
            ['vatId', overview.vatId ?? '', 'off'],
          ] as const
        ).map(([name, value, autoComplete]) => (
          <label key={name} className="text-[14px] font-medium">
            {t(name)}
            <input name={name} defaultValue={value} autoComplete={autoComplete} className={field} />
          </label>
        ))}
        <label className="text-[14px] font-medium">
          {t('country')}
          <select name="country" defaultValue={overview.country} className={field}>
            {SIGNUP_COUNTRIES.map((code) => (
              <option key={code} value={code}>
                {countryName.of(code)}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-3 sm:col-span-2">
          <button type="submit" className={primary} disabled={pending}>
            {pending ? t('saving') : t('save')}
          </button>
          {saved && (
            <p role="status" className="pb-2 text-[14px] text-[var(--fg-muted)]">
              {t('saved')}
            </p>
          )}
        </div>
      </form>
      <Alert message={error} />
    </section>
  )
}

/**
 * Continuing after the trial, and whatever goes with it -- the voucher form,
 * which the page hands in, so that a code is entered where the paid plan is
 * confirmed.
 *
 * Paid by invoice, so there is no payment method to set up: the confirmation
 * is the whole step, and without it the workspace turns read-only when the
 * trial ends.
 */
export function ContinuePanel({
  confirmedAt,
  children,
}: {
  confirmedAt: string | null
  children?: React.ReactNode
}) {
  const t = useTranslations('admin.billing.continue')
  const format = useFormatter()
  const { error, pending, act } = useAction()

  return (
    <section className={card} aria-labelledby="billing-continue">
      <h2 id="billing-continue" className="text-[17px] font-medium">
        {t('title')}
      </h2>
      {confirmedAt ? (
        <p className="mt-1 text-[14px]">
          {t('confirmed', { date: format.dateTime(new Date(confirmedAt), { dateStyle: 'long' }) })}
        </p>
      ) : (
        <>
          <p className="mt-1 text-[14px]">{t('missing')}</p>
          <button
            type="button"
            className={`${primary} mt-3`}
            disabled={pending}
            onClick={() => act(() => confirmPaidPlanAction())}
          >
            {t('confirm')}
          </button>
        </>
      )}
      <p className="mt-2 text-[14px] text-[var(--fg-muted)]">{t('howToPay')}</p>
      <Alert message={error} />
      {children}
    </section>
  )
}

export function InvoicesPanel({ invoices }: { invoices: BillingOverview['invoices'] }) {
  const t = useTranslations('admin.billing.invoices')
  const format = useFormatter()
  const euro = (cents: number) => format.number(cents / 100, { style: 'currency', currency: 'EUR' })

  return (
    <section className={card} aria-labelledby="billing-invoices">
      <h2 id="billing-invoices" className="text-[17px] font-medium">
        {t('title')}
      </h2>
      {invoices.length === 0 ? (
        <p className="mt-1 text-[14px] text-[var(--fg-muted)]">{t('none')}</p>
      ) : (
        <ul className="mt-2 divide-y divide-[var(--border)]">
          {invoices.map((invoice) => (
            <li
              key={invoice.month}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-[15px]"
            >
              <span className="min-w-20 font-medium">{invoice.month}</span>
              <span>{euro(invoice.grossCents ?? invoice.netCents)}</span>
              <span
                className={
                  invoice.status === 'overdue' ? 'text-[var(--warn-fg)]' : 'text-[var(--fg-muted)]'
                }
              >
                {t(`state.${invoice.status as 'paid'}`)}
                {invoice.dueOn &&
                  invoice.payUrl &&
                  ` · ${t('due', { date: format.dateTime(new Date(invoice.dueOn), { dateStyle: 'medium' }) })}`}
              </span>
              {/* The accounting system's portal page for this invoice, where it
                  is paid -- by card or transfer, whatever is set up there. Only
                  admins see this page, and the token in the link opens this one
                  invoice and nothing else. */}
              {invoice.payUrl && (
                <a
                  href={invoice.payUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${primary} px-3 py-1 text-[14px]`}
                >
                  {t('pay')}
                </a>
              )}
              {/* The document through our own route: it is kept here, so a
                  customer can still download it once the portal link is gone. */}
              {invoice.downloadable ? (
                <a
                  href={`/admin/billing/rechnung/${invoice.month}`}
                  className="underline underline-offset-2"
                  download
                >
                  {invoice.number ? `${t('download')} (${invoice.number})` : t('download')}
                </a>
              ) : (
                invoice.number && <span className="text-[var(--fg-muted)]">{t('notYet')}</span>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/**
 * Ending the contract, next to -- and not the same as -- deleting the workspace.
 *
 * The two used to be one control, and that made leaving cost three weeks of
 * work: "delete workspace" took write access away on the spot. Notice to the
 * end of the month is what the terms give (§ 6.2), so it is what the page
 * offers, and the destructive one stays for people who really do want out now.
 */
export function CancelPanel({
  contractEndsOn,
  graceDays,
}: {
  contractEndsOn: string | null
  graceDays: number
}) {
  const t = useTranslations('admin.billing.cancel')
  const format = useFormatter()
  const [open, setOpen] = useState(false)
  const { error, pending, act } = useAction()

  if (contractEndsOn) {
    return (
      <section className={card} aria-labelledby="billing-cancel">
        <h2 id="billing-cancel" className="text-[17px] font-medium">
          {t('title')}
        </h2>
        <p className="mt-1 text-[15px]">
          {t('scheduled', {
            date: format.dateTime(new Date(contractEndsOn), { dateStyle: 'long' }),
          })}
        </p>
        <p className="mt-1 text-[14px] text-[var(--fg-muted)]">
          {t('afterwards', { graceDays: String(graceDays) })}
        </p>
        <button
          type="button"
          className={`${primary} mt-3`}
          disabled={pending}
          onClick={() => act(() => withdrawCancellationAction())}
        >
          {t('undo')}
        </button>
        <Alert message={error} />
      </section>
    )
  }

  return (
    <section className={card} aria-labelledby="billing-cancel">
      <h2 id="billing-cancel" className="text-[17px] font-medium">
        {t('title')}
      </h2>
      <p className="mt-1 text-[14px] text-[var(--fg-muted)]">{t('intro')}</p>
      {!open ? (
        <button type="button" className={`${primary} mt-3`} onClick={() => setOpen(true)}>
          {t('open')}
        </button>
      ) : (
        <>
          <p className="mt-3 text-[15px]">{t('warning', { graceDays: String(graceDays) })}</p>
          <div className="mt-3 flex gap-2">
            <button
              type="button"
              className={primary}
              disabled={pending}
              onClick={() => act(() => requestCancellationAction())}
            >
              {t('confirm')}
            </button>
            <button type="button" className={primary} onClick={() => setOpen(false)}>
              {t('back')}
            </button>
          </div>
        </>
      )}
      <Alert message={error} />
    </section>
  )
}

export function DeletePanel({
  workspaceName,
  deleteAfter,
  graceDays,
}: {
  workspaceName: string
  deleteAfter: string | null
  graceDays: number
}) {
  const t = useTranslations('admin.billing.delete')
  const format = useFormatter()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const { error, pending, act } = useAction()

  if (deleteAfter) {
    return (
      <section className={card} aria-labelledby="billing-delete">
        <h2 id="billing-delete" className="text-[17px] font-medium">
          {t('title')}
        </h2>
        <p className="mt-1 text-[15px]">
          {t('scheduled', { date: format.dateTime(new Date(deleteAfter), { dateStyle: 'long' }) })}
        </p>
        <button
          type="button"
          className={`${primary} mt-3`}
          disabled={pending}
          onClick={() => act(() => cancelWorkspaceDeletionAction())}
        >
          {t('undo')}
        </button>
        <Alert message={error} />
      </section>
    )
  }

  return (
    <section className={card} aria-labelledby="billing-delete">
      <h2 id="billing-delete" className="text-[17px] font-medium">
        {t('title')}
      </h2>
      <p className="mt-1 text-[14px] text-[var(--fg-muted)]">{t('intro')}</p>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 min-h-11 rounded border border-[var(--border-strong)] px-4 text-[15px] text-[var(--danger-fg)] hover:bg-[var(--surface-raised)]"
        >
          {t('open')}
        </button>
      ) : (
        <div className="mt-3">
          <p className="text-[14px]">{t('warning', { days: String(graceDays) })}</p>
          <label
            htmlFor="delete-workspace"
            className="mt-3 block text-[13px] text-[var(--fg-muted)]"
          >
            {t('typeName', { name: workspaceName })}
          </label>
          <input
            id="delete-workspace"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoComplete="off"
            className={field}
          />
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={pending}
              className="min-h-11 rounded border border-[var(--border-strong)] px-3 text-[14px] hover:bg-[var(--surface-raised)]"
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              disabled={pending || typed.trim() !== workspaceName.trim()}
              onClick={() => act(() => requestWorkspaceDeletionAction())}
              className="min-h-11 rounded bg-[var(--danger-fg)] px-3 text-[14px] text-[var(--bg)] disabled:opacity-40"
            >
              {t('confirm')}
            </button>
          </div>
        </div>
      )}
      <Alert message={error} />
    </section>
  )
}
