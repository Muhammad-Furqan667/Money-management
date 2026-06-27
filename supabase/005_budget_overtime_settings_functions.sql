-- ============================================================
-- 005_budget_overtime_settings_functions.sql
-- ============================================================

-- ---------- BUDGETS ----------

create or replace function public.upsert_budget(
  p_token uuid, p_category text, p_month date, p_limit numeric
) returns public.budgets as $$
declare
  v_user_id uuid;
  v_row public.budgets;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  insert into public.budgets (user_id, category, month, limit_amount)
  values (v_user_id, p_category, date_trunc('month', p_month), p_limit)
  on conflict (user_id, category, month)
  do update set limit_amount = excluded.limit_amount
  returning * into v_row;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.delete_budget(p_token uuid, p_id uuid)
returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  delete from public.budgets where id = p_id and user_id = v_user_id;
end;
$$ language plpgsql security definer;

-- Returns each budget for the month alongside actual spend and status
create or replace function public.list_budgets_with_progress(p_token uuid, p_month date)
returns table (
  id uuid, category text, month date, limit_amount numeric,
  spent numeric, percent_used numeric, status text
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select
    b.id, b.category, b.month, b.limit_amount,
    coalesce(s.spent, 0) as spent,
    case when b.limit_amount = 0 then 0
         else round((coalesce(s.spent,0) / b.limit_amount) * 100, 1)
    end as percent_used,
    case
      when b.limit_amount = 0 then 'ok'
      when coalesce(s.spent,0) >= b.limit_amount then 'exceeded'
      when coalesce(s.spent,0) >= b.limit_amount * 0.9 then 'warning'
      else 'ok'
    end as status
  from public.budgets b
  left join (
    select category, sum(amount) as spent
    from public.expenses
    where user_id = v_user_id
      and date_trunc('month', expense_date) = date_trunc('month', p_month)
    group by category
  ) s on s.category = b.category
  where b.user_id = v_user_id
    and date_trunc('month', b.month) = date_trunc('month', p_month)
  order by b.category;
end;
$$ language plpgsql security definer;

-- ---------- OVERTIME ----------

create or replace function public.add_overtime(
  p_token uuid, p_date date, p_hours numeric, p_reason text
) returns public.overtime as $$
declare
  v_user_id uuid;
  v_rate numeric;
  v_row public.overtime;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  select overtime_rate into v_rate from public.users where id = v_user_id;

  insert into public.overtime (user_id, entry_date, extra_hours, reason, hourly_rate_snapshot)
  values (v_user_id, coalesce(p_date, current_date), p_hours, p_reason, coalesce(v_rate, 0))
  returning * into v_row;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.update_overtime(
  p_token uuid, p_id uuid, p_date date, p_hours numeric, p_reason text
) returns public.overtime as $$
declare
  v_user_id uuid;
  v_row public.overtime;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  update public.overtime
    set entry_date = p_date, extra_hours = p_hours, reason = p_reason
    where id = p_id and user_id = v_user_id
    returning * into v_row;
  if v_row is null then
    raise exception 'NOT_FOUND_OR_FORBIDDEN';
  end if;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.delete_overtime(p_token uuid, p_id uuid)
returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  delete from public.overtime where id = p_id and user_id = v_user_id;
end;
$$ language plpgsql security definer;

create or replace function public.list_overtime(
  p_token uuid, p_month date default null, p_page int default 1, p_page_size int default 20
) returns table (
  id uuid, entry_date date, extra_hours numeric, reason text,
  hourly_rate_snapshot numeric, earnings numeric, total_count bigint
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select o.id, o.entry_date, o.extra_hours, o.reason, o.hourly_rate_snapshot,
         (o.extra_hours * o.hourly_rate_snapshot) as earnings,
         count(*) over() as total_count
  from public.overtime o
  where o.user_id = v_user_id
    and (p_month is null or date_trunc('month', o.entry_date) = date_trunc('month', p_month))
  order by o.entry_date desc
  limit p_page_size offset (greatest(p_page,1) - 1) * p_page_size;
end;
$$ language plpgsql security definer;

-- Overtime summary: monthly / yearly / lifetime hours + earnings
create or replace function public.overtime_summary(p_token uuid, p_month date default current_date)
returns table (
  monthly_hours numeric, monthly_earnings numeric,
  yearly_hours numeric, yearly_earnings numeric,
  lifetime_hours numeric, lifetime_earnings numeric
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select
    coalesce(sum(extra_hours) filter (where date_trunc('month', entry_date) = date_trunc('month', p_month)), 0),
    coalesce(sum(extra_hours * hourly_rate_snapshot) filter (where date_trunc('month', entry_date) = date_trunc('month', p_month)), 0),
    coalesce(sum(extra_hours) filter (where date_trunc('year', entry_date) = date_trunc('year', p_month)), 0),
    coalesce(sum(extra_hours * hourly_rate_snapshot) filter (where date_trunc('year', entry_date) = date_trunc('year', p_month)), 0),
    coalesce(sum(extra_hours), 0),
    coalesce(sum(extra_hours * hourly_rate_snapshot), 0)
  from public.overtime
  where user_id = v_user_id;
end;
$$ language plpgsql security definer;

-- ---------- USER SETTINGS / PROFILE ----------

create or replace function public.get_profile(p_token uuid)
returns table (
  id uuid, name text, preferred_currency text, monthly_salary numeric,
  overtime_rate numeric, theme text
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select u.id, u.name, u.preferred_currency, u.monthly_salary, u.overtime_rate,
         coalesce(s.theme, 'light')
  from public.users u
  left join public.user_settings s on s.user_id = u.id
  where u.id = v_user_id;
end;
$$ language plpgsql security definer;

create or replace function public.update_profile(
  p_token uuid, p_name text, p_currency text, p_salary numeric, p_overtime_rate numeric
) returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  if p_name is not null and trim(p_name) <> '' then
    if exists (select 1 from public.users where lower(name) = lower(trim(p_name)) and id <> v_user_id) then
      raise exception 'NAME_TAKEN';
    end if;
    update public.users set name = trim(p_name) where id = v_user_id;
  end if;

  update public.users
    set preferred_currency = coalesce(p_currency, preferred_currency),
        monthly_salary = coalesce(p_salary, monthly_salary),
        overtime_rate = coalesce(p_overtime_rate, overtime_rate)
    where id = v_user_id;
end;
$$ language plpgsql security definer;

create or replace function public.update_theme(p_token uuid, p_theme text)
returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  insert into public.user_settings (user_id, theme)
  values (v_user_id, p_theme)
  on conflict (user_id) do update set theme = excluded.theme, updated_at = now();
end;
$$ language plpgsql security definer;

-- Token-gated wrapper around change_password so the frontend never
-- needs to know or pass a raw user_id — it only ever holds a session token.
create or replace function public.change_password_by_token(
  p_token uuid, p_old_password text, p_new_password text
) returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  perform public.change_password(v_user_id, p_old_password, p_new_password);
end;
$$ language plpgsql security definer;

grant execute on function public.change_password_by_token(uuid, text, text) to anon, authenticated;
grant execute on function public.upsert_budget(uuid, text, date, numeric) to anon, authenticated;
grant execute on function public.delete_budget(uuid, uuid) to anon, authenticated;
grant execute on function public.list_budgets_with_progress(uuid, date) to anon, authenticated;
grant execute on function public.add_overtime(uuid, date, numeric, text) to anon, authenticated;
grant execute on function public.update_overtime(uuid, uuid, date, numeric, text) to anon, authenticated;
grant execute on function public.delete_overtime(uuid, uuid) to anon, authenticated;
grant execute on function public.list_overtime(uuid, date, int, int) to anon, authenticated;
grant execute on function public.overtime_summary(uuid, date) to anon, authenticated;
grant execute on function public.get_profile(uuid) to anon, authenticated;
grant execute on function public.update_profile(uuid, text, text, numeric, numeric) to anon, authenticated;
grant execute on function public.update_theme(uuid, text) to anon, authenticated;
