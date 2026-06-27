-- ============================================================
-- 002_feature_tables.sql
-- All feature tables for the finance app. Every table references
-- public.users(id) so data is fully scoped per user.
-- ============================================================

-- ------------------------------------------------------------
-- USER SETTINGS (theme, defaults — kept separate from users
-- table so it can grow without touching auth-critical columns)
-- ------------------------------------------------------------
create table if not exists public.user_settings (
  user_id         uuid primary key references public.users(id) on delete cascade,
  theme           text not null default 'light' check (theme in ('light', 'dark')),
  default_salary  numeric(14,2) default 0,
  overtime_rate   numeric(10,2) default 0,
  currency        text not null default 'PKR',
  updated_at      timestamptz not null default now()
);

-- ------------------------------------------------------------
-- INCOMES
-- ------------------------------------------------------------
create table if not exists public.incomes (
  id          uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.users(id) on delete cascade,
  amount      numeric(14,2) not null check (amount >= 0),
  category    text not null check (category in ('Salary','Bonus','Freelance','Business','Other')),
  income_date date not null default current_date,
  note        text,
  created_at  timestamptz not null default now()
);

create index if not exists idx_incomes_user_date on public.incomes (user_id, income_date desc);

-- ------------------------------------------------------------
-- EXPENSES
-- ------------------------------------------------------------
create table if not exists public.expenses (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.users(id) on delete cascade,
  amount       numeric(14,2) not null check (amount >= 0),
  category     text not null check (category in (
                 'Petrol','Grocery','Food','Rent','Electricity','Water','Gas',
                 'Internet','Mobile','Medical','Education','Shopping',
                 'Entertainment','Family','Other'
               )),
  expense_date date not null default current_date,
  note         text,
  created_at   timestamptz not null default now()
);

create index if not exists idx_expenses_user_date on public.expenses (user_id, expense_date desc);
create index if not exists idx_expenses_user_category on public.expenses (user_id, category);

-- ------------------------------------------------------------
-- BUDGETS (per category, per month)
-- ------------------------------------------------------------
create table if not exists public.budgets (
  id           uuid primary key default uuid_generate_v4(),
  user_id      uuid not null references public.users(id) on delete cascade,
  category     text not null,
  month        date not null, -- always stored as first-of-month
  limit_amount numeric(14,2) not null check (limit_amount >= 0),
  created_at   timestamptz not null default now(),
  unique (user_id, category, month)
);

create index if not exists idx_budgets_user_month on public.budgets (user_id, month);

-- ------------------------------------------------------------
-- OVERTIME
-- ------------------------------------------------------------
create table if not exists public.overtime (
  id            uuid primary key default uuid_generate_v4(),
  user_id       uuid not null references public.users(id) on delete cascade,
  entry_date    date not null default current_date,
  extra_hours   numeric(6,2) not null check (extra_hours >= 0),
  reason        text,
  hourly_rate_snapshot numeric(10,2) not null, -- rate at time of entry
  created_at    timestamptz not null default now()
);

create index if not exists idx_overtime_user_date on public.overtime (user_id, entry_date desc);

-- ------------------------------------------------------------
-- GROCERY LISTS + ITEMS
-- ------------------------------------------------------------
create table if not exists public.grocery_lists (
  id               uuid primary key default uuid_generate_v4(),
  user_id          uuid not null references public.users(id) on delete cascade,
  title            text not null,
  is_template      boolean not null default false,
  template_name    text, -- e.g. "Monthly Grocery", "Ramadan Grocery"
  status           text not null default 'active' check (status in ('active','completed')),
  converted_to_expense_id uuid references public.expenses(id) on delete set null,
  created_at       timestamptz not null default now(),
  completed_at      timestamptz
);

create index if not exists idx_grocery_lists_user on public.grocery_lists (user_id, created_at desc);

create table if not exists public.grocery_items (
  id               uuid primary key default uuid_generate_v4(),
  list_id          uuid not null references public.grocery_lists(id) on delete cascade,
  item_name        text not null,
  quantity         numeric(10,2) not null default 1,
  unit             text not null default 'pieces' check (unit in
                     ('kg','gram','litre','ml','pieces','packet','bottle','box','dozen','custom')),
  estimated_price  numeric(14,2) default 0,
  actual_price     numeric(14,2),
  purchased        boolean not null default false,
  notes            text,
  created_at       timestamptz not null default now()
);

create index if not exists idx_grocery_items_list on public.grocery_items (list_id);

-- ------------------------------------------------------------
-- LOANS GIVEN (money lent to others)
-- ------------------------------------------------------------
create table if not exists public.loans_given (
  id            uuid primary key default uuid_generate_v4(),
  user_id       uuid not null references public.users(id) on delete cascade,
  person_name   text not null,
  phone_number  text,
  amount        numeric(14,2) not null check (amount > 0),
  loan_date     date not null default current_date,
  due_date      date,
  reason        text,
  notes         text,
  status        text not null default 'Pending' check (status in ('Pending','Partially Returned','Completed')),
  created_at    timestamptz not null default now()
);

create index if not exists idx_loans_given_user on public.loans_given (user_id, status);

create table if not exists public.loan_given_payments (
  id            uuid primary key default uuid_generate_v4(),
  loan_id       uuid not null references public.loans_given(id) on delete cascade,
  amount        numeric(14,2) not null check (amount > 0),
  payment_date  date not null default current_date,
  note          text,
  created_at    timestamptz not null default now()
);

create index if not exists idx_loan_given_payments_loan on public.loan_given_payments (loan_id);

-- ------------------------------------------------------------
-- LOANS TAKEN (money borrowed from others)
-- ------------------------------------------------------------
create table if not exists public.loans_taken (
  id            uuid primary key default uuid_generate_v4(),
  user_id       uuid not null references public.users(id) on delete cascade,
  person_name   text not null,
  phone_number  text,
  amount        numeric(14,2) not null check (amount > 0),
  loan_date     date not null default current_date,
  due_date      date,
  reason        text,
  notes         text,
  status        text not null default 'Pending' check (status in ('Pending','Partially Paid','Completed')),
  created_at    timestamptz not null default now()
);

create index if not exists idx_loans_taken_user on public.loans_taken (user_id, status);

create table if not exists public.loan_taken_payments (
  id            uuid primary key default uuid_generate_v4(),
  loan_id       uuid not null references public.loans_taken(id) on delete cascade,
  amount        numeric(14,2) not null check (amount > 0),
  payment_date  date not null default current_date,
  note          text,
  created_at    timestamptz not null default now()
);

create index if not exists idx_loan_taken_payments_loan on public.loan_taken_payments (loan_id);

-- ------------------------------------------------------------
-- MONTHLY RECORDS (permanent monthly snapshot / archive)
-- Nothing is auto-deleted; this is a rollup table populated by
-- a function (see 004_functions_and_views.sql) that snapshots
-- a month's totals once that month has passed, for fast history
-- browsing without re-aggregating raw rows every time.
-- ------------------------------------------------------------
create table if not exists public.monthly_records (
  id                  uuid primary key default uuid_generate_v4(),
  user_id             uuid not null references public.users(id) on delete cascade,
  month               date not null, -- first-of-month
  total_income        numeric(14,2) not null default 0,
  total_expenses      numeric(14,2) not null default 0,
  total_savings       numeric(14,2) not null default 0,
  total_overtime_hours numeric(8,2) not null default 0,
  total_overtime_earnings numeric(14,2) not null default 0,
  created_at          timestamptz not null default now(),
  unique (user_id, month)
);

create index if not exists idx_monthly_records_user_month on public.monthly_records (user_id, month desc);
