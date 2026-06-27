-- ============================================================
-- 006_grocery_loans_functions.sql
-- ============================================================

-- ---------- GROCERY LISTS ----------

create or replace function public.create_grocery_list(p_token uuid, p_title text, p_is_template boolean, p_template_name text)
returns public.grocery_lists as $$
declare
  v_user_id uuid;
  v_row public.grocery_lists;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  insert into public.grocery_lists (user_id, title, is_template, template_name)
  values (v_user_id, p_title, coalesce(p_is_template, false), p_template_name)
  returning * into v_row;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.duplicate_grocery_list(p_token uuid, p_list_id uuid, p_new_title text)
returns public.grocery_lists as $$
declare
  v_user_id uuid;
  v_new public.grocery_lists;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  insert into public.grocery_lists (user_id, title, is_template, template_name)
  select v_user_id, coalesce(p_new_title, title || ' (Copy)'), false, null
  from public.grocery_lists where id = p_list_id and user_id = v_user_id
  returning * into v_new;

  if v_new is null then
    raise exception 'NOT_FOUND_OR_FORBIDDEN';
  end if;

  insert into public.grocery_items (list_id, item_name, quantity, unit, estimated_price, notes)
  select v_new.id, item_name, quantity, unit, estimated_price, notes
  from public.grocery_items where list_id = p_list_id;

  return v_new;
end;
$$ language plpgsql security definer;

create or replace function public.delete_grocery_list(p_token uuid, p_id uuid)
returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  delete from public.grocery_lists where id = p_id and user_id = v_user_id;
end;
$$ language plpgsql security definer;

create or replace function public.list_grocery_lists(p_token uuid, p_search text default null, p_templates_only boolean default false)
returns table (
  id uuid, title text, is_template boolean, template_name text, status text,
  created_at timestamptz, estimated_total numeric, actual_total numeric, item_count bigint, purchased_count bigint
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select
    gl.id, gl.title, gl.is_template, gl.template_name, gl.status, gl.created_at,
    coalesce(sum(gi.estimated_price * gi.quantity), 0) as estimated_total,
    coalesce(sum(gi.actual_price * gi.quantity), 0) as actual_total,
    count(gi.id) as item_count,
    count(gi.id) filter (where gi.purchased) as purchased_count
  from public.grocery_lists gl
  left join public.grocery_items gi on gi.list_id = gl.id
  where gl.user_id = v_user_id
    and (not p_templates_only or gl.is_template = true)
    and (p_search is null or gl.title ilike '%' || p_search || '%')
  group by gl.id
  order by gl.created_at desc;
end;
$$ language plpgsql security definer;

create or replace function public.get_grocery_list_items(p_token uuid, p_list_id uuid)
returns setof public.grocery_items as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  return query
  select gi.* from public.grocery_items gi
  join public.grocery_lists gl on gl.id = gi.list_id
  where gi.list_id = p_list_id and gl.user_id = v_user_id
  order by gi.created_at;
end;
$$ language plpgsql security definer;

create or replace function public.add_grocery_item(
  p_token uuid, p_list_id uuid, p_name text, p_qty numeric, p_unit text,
  p_estimated numeric, p_notes text
) returns public.grocery_items as $$
declare
  v_user_id uuid;
  v_row public.grocery_items;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  if not exists (select 1 from public.grocery_lists where id = p_list_id and user_id = v_user_id) then
    raise exception 'NOT_FOUND_OR_FORBIDDEN';
  end if;

  insert into public.grocery_items (list_id, item_name, quantity, unit, estimated_price, notes)
  values (p_list_id, p_name, coalesce(p_qty,1), coalesce(p_unit,'pieces'), coalesce(p_estimated,0), p_notes)
  returning * into v_row;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.update_grocery_item(
  p_token uuid, p_item_id uuid, p_name text, p_qty numeric, p_unit text,
  p_estimated numeric, p_actual numeric, p_purchased boolean, p_notes text
) returns public.grocery_items as $$
declare
  v_user_id uuid;
  v_row public.grocery_items;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  update public.grocery_items gi
    set item_name = coalesce(p_name, gi.item_name),
        quantity = coalesce(p_qty, gi.quantity),
        unit = coalesce(p_unit, gi.unit),
        estimated_price = coalesce(p_estimated, gi.estimated_price),
        actual_price = p_actual,
        purchased = coalesce(p_purchased, gi.purchased),
        notes = coalesce(p_notes, gi.notes)
    from public.grocery_lists gl
    where gi.id = p_item_id and gi.list_id = gl.id and gl.user_id = v_user_id
    returning gi.* into v_row;

  if v_row is null then
    raise exception 'NOT_FOUND_OR_FORBIDDEN';
  end if;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.delete_grocery_item(p_token uuid, p_item_id uuid)
returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  delete from public.grocery_items gi
    using public.grocery_lists gl
    where gi.id = p_item_id and gi.list_id = gl.id and gl.user_id = v_user_id;
end;
$$ language plpgsql security definer;

-- Marks a list completed, and optionally converts it into an expense entry
create or replace function public.complete_grocery_list(
  p_token uuid, p_list_id uuid, p_convert_to_expense boolean
) returns public.grocery_lists as $$
declare
  v_user_id uuid;
  v_total numeric;
  v_expense_id uuid;
  v_row public.grocery_lists;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  select coalesce(sum(coalesce(actual_price, estimated_price) * quantity), 0)
    into v_total
    from public.grocery_items where list_id = p_list_id;

  if p_convert_to_expense then
    insert into public.expenses (user_id, amount, category, expense_date, note)
    values (v_user_id, v_total, 'Grocery', current_date, 'Converted from grocery list')
    returning id into v_expense_id;
  end if;

  update public.grocery_lists
    set status = 'completed', completed_at = now(),
        converted_to_expense_id = v_expense_id
    where id = p_list_id and user_id = v_user_id
    returning * into v_row;

  if v_row is null then
    raise exception 'NOT_FOUND_OR_FORBIDDEN';
  end if;
  return v_row;
end;
$$ language plpgsql security definer;

-- ---------- LOANS GIVEN (money lent) ----------

create or replace function public.add_loan_given(
  p_token uuid, p_person text, p_phone text, p_amount numeric,
  p_date date, p_due date, p_reason text, p_notes text
) returns public.loans_given as $$
declare
  v_user_id uuid;
  v_row public.loans_given;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  insert into public.loans_given (user_id, person_name, phone_number, amount, loan_date, due_date, reason, notes)
  values (v_user_id, p_person, p_phone, p_amount, coalesce(p_date, current_date), p_due, p_reason, p_notes)
  returning * into v_row;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.add_loan_given_payment(p_token uuid, p_loan_id uuid, p_amount numeric, p_date date, p_note text)
returns public.loan_given_payments as $$
declare
  v_user_id uuid;
  v_row public.loan_given_payments;
  v_total_paid numeric;
  v_loan_amount numeric;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  if not exists (select 1 from public.loans_given where id = p_loan_id and user_id = v_user_id) then
    raise exception 'NOT_FOUND_OR_FORBIDDEN';
  end if;

  insert into public.loan_given_payments (loan_id, amount, payment_date, note)
  values (p_loan_id, p_amount, coalesce(p_date, current_date), p_note)
  returning * into v_row;

  select amount into v_loan_amount from public.loans_given where id = p_loan_id;
  select coalesce(sum(amount), 0) into v_total_paid from public.loan_given_payments where loan_id = p_loan_id;

  update public.loans_given
    set status = case
      when v_total_paid >= v_loan_amount then 'Completed'
      when v_total_paid > 0 then 'Partially Returned'
      else 'Pending'
    end
    where id = p_loan_id;

  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.delete_loan_given(p_token uuid, p_id uuid)
returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  delete from public.loans_given where id = p_id and user_id = v_user_id;
end;
$$ language plpgsql security definer;

create or replace function public.list_loans_given(p_token uuid, p_status text default null, p_search text default null)
returns table (
  id uuid, person_name text, phone_number text, amount numeric, loan_date date,
  due_date date, reason text, notes text, status text, total_paid numeric, remaining numeric
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select lg.id, lg.person_name, lg.phone_number, lg.amount, lg.loan_date, lg.due_date,
         lg.reason, lg.notes, lg.status,
         coalesce(p.paid, 0) as total_paid,
         lg.amount - coalesce(p.paid, 0) as remaining
  from public.loans_given lg
  left join (select loan_id, sum(amount) as paid from public.loan_given_payments group by loan_id) p
    on p.loan_id = lg.id
  where lg.user_id = v_user_id
    and (p_status is null or lg.status = p_status)
    and (p_search is null or lg.person_name ilike '%' || p_search || '%')
  order by lg.due_date asc nulls last, lg.loan_date desc;
end;
$$ language plpgsql security definer;

create or replace function public.get_loan_given_payments(p_token uuid, p_loan_id uuid)
returns setof public.loan_given_payments as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  return query
  select lgp.* from public.loan_given_payments lgp
  join public.loans_given lg on lg.id = lgp.loan_id
  where lgp.loan_id = p_loan_id and lg.user_id = v_user_id
  order by lgp.payment_date desc;
end;
$$ language plpgsql security definer;

-- ---------- LOANS TAKEN (money borrowed) ----------

create or replace function public.add_loan_taken(
  p_token uuid, p_person text, p_phone text, p_amount numeric,
  p_date date, p_due date, p_reason text, p_notes text
) returns public.loans_taken as $$
declare
  v_user_id uuid;
  v_row public.loans_taken;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  insert into public.loans_taken (user_id, person_name, phone_number, amount, loan_date, due_date, reason, notes)
  values (v_user_id, p_person, p_phone, p_amount, coalesce(p_date, current_date), p_due, p_reason, p_notes)
  returning * into v_row;
  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.add_loan_taken_payment(p_token uuid, p_loan_id uuid, p_amount numeric, p_date date, p_note text)
returns public.loan_taken_payments as $$
declare
  v_user_id uuid;
  v_row public.loan_taken_payments;
  v_total_paid numeric;
  v_loan_amount numeric;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  if not exists (select 1 from public.loans_taken where id = p_loan_id and user_id = v_user_id) then
    raise exception 'NOT_FOUND_OR_FORBIDDEN';
  end if;

  insert into public.loan_taken_payments (loan_id, amount, payment_date, note)
  values (p_loan_id, p_amount, coalesce(p_date, current_date), p_note)
  returning * into v_row;

  select amount into v_loan_amount from public.loans_taken where id = p_loan_id;
  select coalesce(sum(amount), 0) into v_total_paid from public.loan_taken_payments where loan_id = p_loan_id;

  update public.loans_taken
    set status = case
      when v_total_paid >= v_loan_amount then 'Completed'
      when v_total_paid > 0 then 'Partially Paid'
      else 'Pending'
    end
    where id = p_loan_id;

  return v_row;
end;
$$ language plpgsql security definer;

create or replace function public.delete_loan_taken(p_token uuid, p_id uuid)
returns void as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  delete from public.loans_taken where id = p_id and user_id = v_user_id;
end;
$$ language plpgsql security definer;

create or replace function public.list_loans_taken(p_token uuid, p_status text default null, p_search text default null)
returns table (
  id uuid, person_name text, phone_number text, amount numeric, loan_date date,
  due_date date, reason text, notes text, status text, total_paid numeric, remaining numeric
) as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);

  return query
  select lt.id, lt.person_name, lt.phone_number, lt.amount, lt.loan_date, lt.due_date,
         lt.reason, lt.notes, lt.status,
         coalesce(p.paid, 0) as total_paid,
         lt.amount - coalesce(p.paid, 0) as remaining
  from public.loans_taken lt
  left join (select loan_id, sum(amount) as paid from public.loan_taken_payments group by loan_id) p
    on p.loan_id = lt.id
  where lt.user_id = v_user_id
    and (p_status is null or lt.status = p_status)
    and (p_search is null or lt.person_name ilike '%' || p_search || '%')
  order by lt.due_date asc nulls last, lt.loan_date desc;
end;
$$ language plpgsql security definer;

create or replace function public.get_loan_taken_payments(p_token uuid, p_loan_id uuid)
returns setof public.loan_taken_payments as $$
declare
  v_user_id uuid;
begin
  select user_id into v_user_id from public.validate_session(p_token);
  return query
  select ltp.* from public.loan_taken_payments ltp
  join public.loans_taken lt on lt.id = ltp.loan_id
  where ltp.loan_id = p_loan_id and lt.user_id = v_user_id
  order by ltp.payment_date desc;
end;
$$ language plpgsql security definer;

grant execute on function public.create_grocery_list(uuid, text, boolean, text) to anon, authenticated;
grant execute on function public.duplicate_grocery_list(uuid, uuid, text) to anon, authenticated;
grant execute on function public.delete_grocery_list(uuid, uuid) to anon, authenticated;
grant execute on function public.list_grocery_lists(uuid, text, boolean) to anon, authenticated;
grant execute on function public.get_grocery_list_items(uuid, uuid) to anon, authenticated;
grant execute on function public.add_grocery_item(uuid, uuid, text, numeric, text, numeric, text) to anon, authenticated;
grant execute on function public.update_grocery_item(uuid, uuid, text, numeric, text, numeric, numeric, boolean, text) to anon, authenticated;
grant execute on function public.delete_grocery_item(uuid, uuid) to anon, authenticated;
grant execute on function public.complete_grocery_list(uuid, uuid, boolean) to anon, authenticated;
grant execute on function public.add_loan_given(uuid, text, text, numeric, date, date, text, text) to anon, authenticated;
grant execute on function public.add_loan_given_payment(uuid, uuid, numeric, date, text) to anon, authenticated;
grant execute on function public.delete_loan_given(uuid, uuid) to anon, authenticated;
grant execute on function public.list_loans_given(uuid, text, text) to anon, authenticated;
grant execute on function public.get_loan_given_payments(uuid, uuid) to anon, authenticated;
grant execute on function public.add_loan_taken(uuid, text, text, numeric, date, date, text, text) to anon, authenticated;
grant execute on function public.add_loan_taken_payment(uuid, uuid, numeric, date, text) to anon, authenticated;
grant execute on function public.delete_loan_taken(uuid, uuid) to anon, authenticated;
grant execute on function public.list_loans_taken(uuid, text, text) to anon, authenticated;
grant execute on function public.get_loan_taken_payments(uuid, uuid) to anon, authenticated;
