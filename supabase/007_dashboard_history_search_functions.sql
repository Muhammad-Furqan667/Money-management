-- ============================================================
-- 007_dashboard_history_search_functions.sql
-- ============================================================

-- ---------- DASHBOARD SUMMARY ----------
-- One call returns every figure the dashboard cards need for a given month.
create or replace function public.dashboard_summary(p_token uuid, p_month date default current_date)
returns table (
  total_income numeric,
  total_expenses numeric,
  remaining_balance numeric,
  monthly_savings numeric,
  yearly_savings numeric,
  lifetime_savings numeric,
  overtime_hours numeric,
  overtime_earnings numeric,
  outstanding_lent numeric,
  outstanding_borrowed numeric
) as $$
declare
  v_user_id uuid;
  v_income numeric;
  v_expenses numeric;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  select coalesce(sum(amount),0) into v_income from public.incomes
    where user_id = v_user_id and date_trunc('month', income_date) = date_trunc('month', p_month);

  select coalesce(sum(amount),0) into v_expenses from public.expenses
    where user_id = v_user_id and date_trunc('month', expense_date) = date_trunc('month', p_month);

  return query
  select
    v_income,
    v_expenses,
    v_income - v_expenses,
    v_income - v_expenses,
    (select coalesce(sum(amount),0) from public.incomes where user_id = v_user_id and date_trunc('year', income_date) = date_trunc('year', p_month))
      - (select coalesce(sum(amount),0) from public.expenses where user_id = v_user_id and date_trunc('year', expense_date) = date_trunc('year', p_month)),
    (select coalesce(sum(amount),0) from public.incomes where user_id = v_user_id)
      - (select coalesce(sum(amount),0) from public.expenses where user_id = v_user_id),
    (select coalesce(sum(extra_hours),0) from public.overtime where user_id = v_user_id and date_trunc('month', entry_date) = date_trunc('month', p_month)),
    (select coalesce(sum(extra_hours * hourly_rate_snapshot),0) from public.overtime where user_id = v_user_id and date_trunc('month', entry_date) = date_trunc('month', p_month)),
    (select coalesce(sum(lg.amount) - coalesce(sum(p.paid),0), 0)
       from public.loans_given lg
       left join (select loan_id, sum(amount) as paid from public.loan_given_payments group by loan_id) p on p.loan_id = lg.id
       where lg.user_id = v_user_id and lg.status <> 'Completed'),
    (select coalesce(sum(lt.amount) - coalesce(sum(p.paid),0), 0)
       from public.loans_taken lt
       left join (select loan_id, sum(amount) as paid from public.loan_taken_payments group by loan_id) p on p.loan_id = lt.id
       where lt.user_id = v_user_id and lt.status <> 'Completed');
end;
$$ language plpgsql security definer;

-- Recent activity feed for the dashboard (expenses, loan due dates, budget warnings, grocery lists)
create or replace function public.dashboard_recent_expenses(p_token uuid, p_limit int default 5)
returns setof public.expenses as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  return query select * from public.expenses where user_id = v_user_id order by expense_date desc, created_at desc limit p_limit;
end;
$$ language plpgsql security definer;

create or replace function public.dashboard_upcoming_loan_dues(p_token uuid, p_limit int default 5)
returns table (kind text, person_name text, amount numeric, due_date date) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  return query
  select 'lent'::text, person_name, amount, due_date from public.loans_given
    where user_id = v_user_id and status <> 'Completed' and due_date is not null
  union all
  select 'borrowed'::text, person_name, amount, due_date from public.loans_taken
    where user_id = v_user_id and status <> 'Completed' and due_date is not null
  order by due_date asc
  limit p_limit;
end;
$$ language plpgsql security definer;

create or replace function public.dashboard_recent_grocery_lists(p_token uuid, p_limit int default 5)
returns setof public.grocery_lists as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  return query select * from public.grocery_lists where user_id = v_user_id order by created_at desc limit p_limit;
end;
$$ language plpgsql security definer;

-- ---------- MONTHLY HISTORY ----------

-- Snapshots a month into monthly_records (idempotent upsert). Call this
-- when viewing a past month for the first time, or via a scheduled job.
create or replace function public.snapshot_month(p_token uuid, p_month date)
returns public.monthly_records as $$
declare
  v_user_id uuid;
  v_row public.monthly_records;
  v_income numeric;
  v_expenses numeric;
  v_hours numeric;
  v_earnings numeric;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  select coalesce(sum(amount),0) into v_income from public.incomes
    where user_id = v_user_id and date_trunc('month', income_date) = date_trunc('month', p_month);
  select coalesce(sum(amount),0) into v_expenses from public.expenses
    where user_id = v_user_id and date_trunc('month', expense_date) = date_trunc('month', p_month);
  select coalesce(sum(extra_hours),0), coalesce(sum(extra_hours*hourly_rate_snapshot),0)
    into v_hours, v_earnings from public.overtime
    where user_id = v_user_id and date_trunc('month', entry_date) = date_trunc('month', p_month);

  insert into public.monthly_records (user_id, month, total_income, total_expenses, total_savings, total_overtime_hours, total_overtime_earnings)
  values (v_user_id, date_trunc('month', p_month), v_income, v_expenses, v_income - v_expenses, v_hours, v_earnings)
  on conflict (user_id, month) do update set
    total_income = excluded.total_income,
    total_expenses = excluded.total_expenses,
    total_savings = excluded.total_savings,
    total_overtime_hours = excluded.total_overtime_hours,
    total_overtime_earnings = excluded.total_overtime_earnings
  returning * into v_row;

  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.list_monthly_history(p_token uuid)
returns setof public.monthly_records as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  return query select * from public.monthly_records where user_id = v_user_id order by month desc;
end;
$$ language plpgsql security definer;

-- ---------- GLOBAL SEARCH ----------
-- Searches across incomes, expenses, grocery lists, loans given, loans taken.
create or replace function public.global_search(p_token uuid, p_query text)
returns table (
  source text, id uuid, title text, subtitle text, amount numeric, record_date date
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select 'income'::text, i.id, i.category, i.note, i.amount, i.income_date
  from public.incomes i where i.user_id = v_user_id and (i.note ilike '%'||p_query||'%' or i.category ilike '%'||p_query||'%')
  union all
  select 'expense'::text, e.id, e.category, e.note, e.amount, e.expense_date
  from public.expenses e where e.user_id = v_user_id and (e.note ilike '%'||p_query||'%' or e.category ilike '%'||p_query||'%')
  union all
  select 'grocery_list'::text, gl.id, gl.title, gl.status, null::numeric, gl.created_at::date
  from public.grocery_lists gl where gl.user_id = v_user_id and gl.title ilike '%'||p_query||'%'
  union all
  select 'loan_given'::text, lg.id, lg.person_name, lg.reason, lg.amount, lg.loan_date
  from public.loans_given lg where lg.user_id = v_user_id and (lg.person_name ilike '%'||p_query||'%' or lg.reason ilike '%'||p_query||'%')
  union all
  select 'loan_taken'::text, lt.id, lt.person_name, lt.reason, lt.amount, lt.loan_date
  from public.loans_taken lt where lt.user_id = v_user_id and (lt.person_name ilike '%'||p_query||'%' or lt.reason ilike '%'||p_query||'%')
  order by record_date desc nulls last
  limit 50;
end;
$$ language plpgsql security definer;

grant execute on function public.dashboard_summary(uuid, date) to anon, authenticated;
grant execute on function public.dashboard_recent_expenses(uuid, int) to anon, authenticated;
grant execute on function public.dashboard_upcoming_loan_dues(uuid, int) to anon, authenticated;
grant execute on function public.dashboard_recent_grocery_lists(uuid, int) to anon, authenticated;
grant execute on function public.snapshot_month(uuid, date) to anon, authenticated;
grant execute on function public.list_monthly_history(uuid) to anon, authenticated;
grant execute on function public.global_search(uuid, text) to anon, authenticated;
