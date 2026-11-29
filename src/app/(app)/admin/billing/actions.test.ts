import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * The billing page's actions, between the session and the domain: who they act
 * for, and what they hand back. What the database makes of them has its own
 * tests.
 */

// Who is signed in, and what confirming does to the database, both have their
// own tests. What this file is about is the layer above them.
vi.mock('next/cache', () => ({ revalidatePath: () => {} }))
vi.mock('next-intl/server', () => ({ getTranslations: async () => (key: string) => key }))
vi.mock('@/server/auth/session', () => ({
  readSession: async () => ({ tenantId: 't-1', memberId: 'm-1', tenantRole: 'admin' }),
}))
const confirmPaidPlan = vi.hoisted(() => vi.fn(async () => {}))
vi.mock('@/cloud/workspace/account', () => ({
  confirmPaidPlan,
  changePlan: async () => {},
  updateBillingDetails: async () => {},
  requestWorkspaceDeletion: async () => new Date(),
  cancelWorkspaceDeletion: async () => {},
  requestCancellation: async () => new Date(),
  withdrawCancellation: async () => {},
}))
const redeemVoucher = vi.hoisted(() =>
  vi.fn(async (_actor: unknown, code: unknown) => ({
    code: String(code).toUpperCase(),
    percent: 20,
    durationMonths: 3,
    monthsLeft: 3,
  })),
)
vi.mock('@/cloud/workspace/voucher', () => ({ redeemVoucher }))

beforeEach(() => {
  vi.resetModules()
})

describe('confirming the paid plan', () => {
  it('confirms it for the signed-in workspace, with nothing to set up', async () => {
    // Paid by invoice: no page to send the browser to, and no build flag to ask.
    const { confirmPaidPlanAction } = await import('./actions')
    expect(await confirmPaidPlanAction()).toEqual({ ok: true, data: null })
    expect(confirmPaidPlan).toHaveBeenCalledWith(expect.objectContaining({ tenantId: 't-1' }))
  })
})

describe('redeeming a voucher', () => {
  it('redeems it for the signed-in workspace', async () => {
    const { redeemVoucherAction } = await import('./actions')
    expect(await redeemVoucherAction('spring26')).toEqual({
      ok: true,
      data: { code: 'SPRING26', percent: 20, durationMonths: 3, monthsLeft: 3 },
    })
    expect(redeemVoucher).toHaveBeenCalledWith(
      expect.objectContaining({ tenantId: 't-1' }),
      'spring26',
    )
  })

  it('stops a workspace from trying code after code', async () => {
    const { redeemVoucherAction } = await import('./actions')
    redeemVoucher.mockClear()
    const answers = []
    for (let attempt = 0; attempt < 12; attempt++) answers.push(await redeemVoucherAction('X'))
    // Ten an hour: plenty for somebody mistyping, nothing for somebody guessing.
    expect(redeemVoucher).toHaveBeenCalledTimes(10)
    expect(answers.at(-1)).toMatchObject({ ok: false, messageKey: 'errors.tooManyRequests' })
  })
})
