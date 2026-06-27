-- ============================================================
-- 004_income_expense_functions.sql
-- All income & expense CRUD goes through these token-gated
-- functions. Pattern repeated across every module:
--   1. validate_session(p_token) -> resolve user_id
--   2. perform the operation scoped to that user_id only
--   3. never trust a user_id passed directly from the client
-- ============================================================

-- ---------- INCOMES ----------

create or replace function public.add_income(
  p_token uuid, p_amount numeric, p_category text, p_date date, p_note text
) returns public.incomes as $$
declare
  v_user_id uuid;
  v_row public.incomes;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  insert into public.incomes (user_id, amount, category, income_date, note)
  values (v_user_id, p_amount, p_category, coalesce(p_date, current_date), p_note)
  returning * into v_row;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.update_income(
  p_token uuid, p_id uuid, p_amount numeric, p_category text, p_date date, p_note text
) returns public.incomes as $$
declare
  v_user_id uuid;
  v_row public.incomes;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  update public.incomes
    set amount = p_amount, category = p_category, income_date = p_date, note = p_note
    where id = p_id and user_id = v_user_id
    returning * into v_row;
  if v_row is null then
    raise exception 'NOT_FOUND_OR_FORBIDDEN';
  end if;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.delete_income(p_token uuid, p_id uuid)
returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  delete from public.incomes where id = p_id and user_id = v_user_id;
end;
$$ language plpgsql security definer;

-- List incomes with optional filters + pagination
create or replace function public.list_incomes(
  p_token uuid,
  p_search text default null,
  p_category text default null,
  p_month date default null,
  p_page int default 1,
  p_page_size int default 20
) returns table (
  id uuid, amount numeric, category text, income_date date, note text,
  created_at timestamptz, total_count bigint
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select i.id, i.amount, i.category, i.income_date, i.note, i.created_at,
         count(*) over() as total_count
  from public.incomes i
  where i.user_id = v_user_id
    and (p_category is null or i.category = p_category)
    and (p_month is null or date_trunc('month', i.income_date) = date_trunc('month', p_month))
    and (p_search is null or i.note ilike '%' || p_search || '%')
  order by i.income_date desc, i.created_at desc
  limit p_page_size offset (greatest(p_page,1) - 1) * p_page_size;
end;
$$ language plpgsql security definer;

-- ---------- EXPENSES ----------

create or replace function public.add_expense(
  p_token uuid, p_amount numeric, p_category text, p_date date, p_note text
) returns public.expenses as $$
declare
  v_user_id uuid;
  v_row public.expenses;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  insert into public.expenses (user_id, amount, category, expense_date, note)
  values (v_user_id, p_amount, p_category, coalesce(p_date, current_date), p_note)
  returning * into v_row;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.update_expense(
  p_token uuid, p_id uuid, p_amount numeric, p_category text, p_date date, p_note text
) returns public.expenses as $$
declare
  v_user_id uuid;
  v_row public.expenses;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  update public.expenses
    set amount = p_amount, category = p_category, expense_date = p_date, note = p_note
    where id = p_id and user_id = v_user_id
    returning * into v_row;
  if v_row is null then
    raise exception 'NOT_FOUND_OR_FORBIDDEN';
  end if;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.delete_expense(p_token uuid, p_id uuid)
returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  delete from public.expenses where id = p_id and user_id = v_user_id;
end;
$$ language plpgsql security definer;

create or replace function public.list_expenses(
  p_token uuid,
  p_search text default null,
  p_category text default null,
  p_month date default null,
  p_page int default 1,
  p_page_size int default 20
) returns table (
  id uuid, amount numeric, category text, expense_date date, note text,
  created_at timestamptz, total_count bigint
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select e.id, e.amount, e.category, e.expense_date, e.note, e.created_at,
         count(*) over() as total_count
  from public.expenses e
  where e.user_id = v_user_id
    and (p_category is null or e.category = p_category)
    and (p_month is null or date_trunc('month', e.expense_date) = date_trunc('month', p_month))
    and (p_search is null or e.note ilike '%' || p_search || '%')
  order by e.expense_date desc, e.created_at desc
  limit p_page_size offset (greatest(p_page,1) - 1) * p_page_size;
end;
$$ language plpgsql security definer;

grant execute on function public.add_income(uuid, numeric, text, date, text) to anon, authenticated;
grant execute on function public.update_income(uuid, uuid, numeric, text, date, text) to anon, authenticated;
grant execute on function public.delete_income(uuid, uuid) to anon, authenticated;
grant execute on function public.list_incomes(uuid, text, text, date, int, int) to anon, authenticated;
grant execute on function public.add_expense(uuid, numeric, text, date, text) to anon, authenticated;
grant execute on function public.update_expense(uuid, uuid, numeric, text, date, text) to anon, authenticated;
grant execute on function public.delete_expense(uuid, uuid) to anon, authenticated;
grant execute on function public.list_expenses(uuid, text, text, date, int, int) to anon, authenticated;
