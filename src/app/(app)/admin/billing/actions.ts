'use server'

import { revalidatePath } from 'next/cache'
import { currentActor, fail, toResult, type ActionResult } from '@/server/actions/context'
import { rateLimiter } from '@/server/auth/ratelimit'
import { checkVatId } from '@/cloud/tax/vies'
import { redeemVoucher, type ActiveVoucher } from '@/cloud/workspace/voucher'
import {
  cancelWorkspaceDeletion,
  changePlan,
  confirmPaidPlan,
  requestCancellation,
  requestWorkspaceDeletion,
  updateBillingDetails,
  withdrawCancellation,
} from '@/cloud/workspace/account'

/**
 * The billing page's writes. Only a cloud build has the page that calls them;
 * every one checks for a tenant admin in the domain, and the database refuses
 * anybody else on its own.
 */

/**
 * Per workspace, not per address: the guessing that matters is somebody trying
 * codes, and they are signed in. Ten an hour is plenty for mistyping one.
 */
const voucherAttempts = rateLimiter({ limit: 10, windowMs: 60 * 60_000 })

async function run<T>(
  fn: (actor: NonNullable<Awaited<ReturnType<typeof currentActor>>>) => Promise<T>,
) {
  const actor = await currentActor()
  if (!actor) return fail<T>('unauthenticated', 'unauthenticated')
  try {
    const data = await fn(actor)
    revalidatePath('/', 'layout')
    return { ok: true, data } as ActionResult<T>
  } catch (error) {
    return toResult<T>(error)
  }
}

export async function changePlanAction(plan: string): Promise<ActionResult<null>> {
  return run(async (actor) => {
    await changePlan(actor, plan)
    return null
  })
}

export async function updateBillingDetailsAction(
  raw: Record<string, unknown>,
): Promise<ActionResult<null>> {
  return run(async (actor) => {
    await updateBillingDetails(actor, raw, (vatId) => checkVatId(vatId))
    return null
  })
}

/** The admin's yes to the paid plan after the trial. Paid by invoice: nothing to set up. */
export async function confirmPaidPlanAction(): Promise<ActionResult<null>> {
  return run(async (actor) => {
    await confirmPaidPlan(actor)
    return null
  })
}

export async function redeemVoucherAction(code: string): Promise<ActionResult<ActiveVoucher>> {
  const actor = await currentActor()
  if (actor && !voucherAttempts.take(actor.tenantId)) return fail('forbidden', 'tooManyRequests')
  return run((actor) => redeemVoucher(actor, code))
}

export async function requestWorkspaceDeletionAction(): Promise<ActionResult<string>> {
  return run(async (actor) => (await requestWorkspaceDeletion(actor)).toISOString())
}

export async function cancelWorkspaceDeletionAction(): Promise<ActionResult<null>> {
  return run(async (actor) => {
    await cancelWorkspaceDeletion(actor)
    return null
  })
}

export async function requestCancellationAction(): Promise<ActionResult<string>> {
  return run(async (actor) => (await requestCancellation(actor)).toISOString())
}

export async function withdrawCancellationAction(): Promise<ActionResult<null>> {
  return run(async (actor) => {
    await withdrawCancellation(actor)
    return null
  })
}
