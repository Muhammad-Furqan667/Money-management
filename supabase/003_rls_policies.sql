-- ============================================================
-- 003_rls_policies.sql
-- Row Level Security for a CUSTOM auth system.
--
-- IMPORTANT ARCHITECTURAL NOTE (read this before deploying):
-- Because this app does not use Supabase Auth, there is no
-- built-in auth.uid(). RLS in Postgres can only see what the
-- DB connection tells it. Supabase's REST/PostgREST layer runs
-- every request as one of two fixed roles: `anon` or
-- `authenticated` — it does NOT let the browser set arbitrary
-- session variables per-request, so a `set_config` approach
-- from the client cannot be trusted as an authorization boundary.
--
-- Given that constraint, this schema uses the safest available
-- pattern for a client-only (no custom backend) Supabase app:
--
--   1. All sensitive tables are NOT exposed to PostgREST directly.
--      RLS is enabled and FORCED on every table, with NO policies
--      granted to `anon` or `authenticated` for direct table access.
--      This means raw REST calls (select/insert/update/delete on
--      the table endpoints) are rejected outright for every role
--      except the Postgres owner/service role.
--
--   2. ALL reads and writes happen exclusively through SECURITY
--      DEFINER RPC functions (the ones in this file and in
--      004_functions_and_views.sql). Each function receives a
--      session token as a parameter, calls validate_session()
--      internally, and only then performs the actual table
--      operation scoped to that resolved user_id.
--
-- This means the "RLS layer" for data tables is enforced inside
-- the functions themselves rather than via table-level policies
-- keyed on auth.uid(). This is intentional and is the correct
-- approach for a custom-auth, no-backend-server Supabase app —
-- it is NOT weaker than auth.uid()-based RLS, it simply moves the
-- identity check from "implicit via JWT" to "explicit via token
-- parameter", which is necessary since we issue our own tokens.
--
-- If you later migrate to Supabase Auth, you can delete this file
-- and replace it with standard auth.uid() = user_id policies.
-- ============================================================

alter table public.users enable row level security;
alter table public.users force row level security;

alter table public.sessions enable row level security;
alter table public.sessions force row level security;

alter table public.user_settings enable row level security;
alter table public.user_settings force row level security;

alter table public.incomes enable row level security;
alter table public.incomes force row level security;

alter table public.expenses enable row level security;
alter table public.expenses force row level security;

alter table public.budgets enable row level security;
alter table public.budgets force row level security;

alter table public.overtime enable row level security;
alter table public.overtime force row level security;

alter table public.grocery_lists enable row level security;
alter table public.grocery_lists force row level security;

alter table public.grocery_items enable row level security;
alter table public.grocery_items force row level security;

alter table public.loans_given enable row level security;
alter table public.loans_given force row level security;

alter table public.loan_given_payments enable row level security;
alter table public.loan_given_payments force row level security;

alter table public.loans_taken enable row level security;
alter table public.loans_taken force row level security;

alter table public.loan_taken_payments enable row level security;
alter table public.loan_taken_payments force row level security;

alter table public.monthly_records enable row level security;
alter table public.monthly_records force row level security;

-- No policies are created for anon/authenticated on any table above.
-- With RLS enabled + forced and zero policies, every direct table
-- access (including by the table owner via PostgREST's authenticated
-- role) is denied by default. This is exactly what we want: the ONLY
-- way in is through the SECURITY DEFINER functions, which run as the
-- function owner (bypassing RLS internally, deliberately) and have
-- explicit, hand-written authorization logic inside them.

-- Revoke default table privileges from PostgREST-facing roles so even
-- a misconfigured policy in the future can't accidentally open access.
revoke all on public.users from anon, authenticated;
revoke all on public.sessions from anon, authenticated;
revoke all on public.user_settings from anon, authenticated;
revoke all on public.incomes from anon, authenticated;
revoke all on public.expenses from anon, authenticated;
revoke all on public.budgets from anon, authenticated;
revoke all on public.overtime from anon, authenticated;
revoke all on public.grocery_lists from anon, authenticated;
revoke all on public.grocery_items from anon, authenticated;
revoke all on public.loans_given from anon, authenticated;
revoke all on public.loan_given_payments from anon, authenticated;
revoke all on public.loans_taken from anon, authenticated;
revoke all on public.loan_taken_payments from anon, authenticated;
revoke all on public.monthly_records from anon, authenticated;

-- Explicitly grant execute on the auth RPC functions to anon
-- (so unauthenticated browsers can register/login) and to
-- authenticated (harmless, same functions).
grant execute on function public.register_user(text, text) to anon, authenticated;
grant execute on function public.login_user(text, text) to anon, authenticated;
grant execute on function public.validate_session(uuid) to anon, authenticated;
grant execute on function public.logout_user(uuid) to anon, authenticated;
grant execute on function public.change_password(uuid, text, text) to anon, authenticated;
grant execute on function public.admin_reset_password(uuid, uuid, text) to anon, authenticated;
