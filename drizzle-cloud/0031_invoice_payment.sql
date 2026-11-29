-- ═══════════════════════════════════════════════════════════════════════════
-- Cloud only. The customer pays the invoice; we no longer collect.
--
-- Until now a card or account was kept with a payment provider and charged two
-- days after the invoice. Now the accounting system does both halves, as it
-- does for roleALPHA: it issues the invoice with a due date, and the customer
-- pays it there -- by transfer, or online through its portal. The billing run
-- asks it whether an invoice is paid. So:
--
--   * a period is invoiced, then overdue when its due date passes unpaid, then
--     paid -- there is no charging and no failed charge any more;
--   * nobody keeps a payment method, so the trial ends in the paid plan only
--     when a workspace admin confirms it, and that confirmation is recorded;
--   * the payment provider's webhook and its events are gone.
--
-- Nothing was ever collected through the old path in production, so no data is
-- carried over: the columns that belonged to it are dropped.
-- ═══════════════════════════════════════════════════════════════════════════

-- billing_period: from computed to paid, without a collection in between.
alter table billing_period drop constraint billing_period_status_check;
update billing_period set status = 'invoiced' where status in ('charging', 'failed');
alter table billing_period
  add constraint billing_period_status_check
    check (status in ('computed', 'held', 'void', 'invoiced', 'overdue', 'paid'));

-- The day payment is due, as stated on the invoice. Was the collection date.
alter table billing_period rename column charge_after to due_on;
alter table billing_period drop column payment_ref, drop column attempts;
drop index billing_period_status_idx;
create index billing_period_status_idx on billing_period (status, due_on);

comment on column billing_period.invoice_url is
  'The accounting system''s portal page for the invoice, with its access token: '
  'where a workspace admin pays it. Shown to admins only.';

-- billing_account: a confirmation instead of a payment method.
alter table billing_account
  drop column payment_customer_ref,
  drop column payment_method_ready,
  -- When a workspace admin confirmed that the workspace continues in the paid
  -- plan after the trial, and who. Null: not confirmed, and a trial that ends
  -- without it leaves the workspace read-only.
  add column paid_plan_confirmed_at timestamptz,
  add column paid_plan_confirmed_by uuid;

-- The payment provider's webhook, and what it stored.
drop function if exists app.cloud_record_payment_event(text, text, jsonb);
drop function if exists app.cloud_set_payment_customer(text);
drop table payment_event;

-- Their result columns change; re-created by sql/956_operator_functions.sql.
drop function if exists app.op_tenants(uuid);
drop function if exists app.op_periods(uuid);
