-- ============================================================
-- 001_extensions_and_auth.sql
-- Extensions, custom users table (name + bcrypt password),
-- and a custom session table since we are NOT using Supabase Auth.
-- ============================================================

-- pgcrypto gives us bcrypt-compatible hashing via crypt()/gen_salt()
create extension if not exists pgcrypto;
create extension if not exists "uuid-ossp";

-- ------------------------------------------------------------
-- USERS
-- Custom auth: users log in with "name" + "password" only.
-- Password is NEVER stored in plain text. We store a bcrypt hash
-- generated with crypt(password, gen_salt('bf', 12)).
-- ------------------------------------------------------------
create table if not exists public.users (
  id                  uuid primary key default uuid_generate_v4(),
  name                text not null unique,
  password_hash       text not null,
  is_admin            boolean not null default false,
  is_disabled         boolean not null default false,
  preferred_currency  text not null default 'PKR',
  monthly_salary      numeric(14,2) default 0,
  overtime_rate       numeric(10,2) default 0, -- pay per hour
  created_at          timestamptz not null default now(),
  last_login_at       timestamptz
);

create index if not exists idx_users_name on public.users (lower(name));

-- ------------------------------------------------------------
-- SESSIONS
-- Since we bypass Supabase Auth entirely, we issue our own
-- opaque session tokens (random UUID) stored here with an
-- expiry. The frontend stores this token (in localStorage)
-- and sends it as a bearer-style identifier on requests that
-- need to know "who is logged in" client-side. Server-side
-- enforcement still happens via RLS using current_setting,
-- see 003_rls_policies.sql for how this is wired through
-- Postgres session variables set per-request by the service layer.
-- ------------------------------------------------------------
create table if not exists public.sessions (
  token       uuid primary key default uuid_generate_v4(),
  user_id     uuid not null references public.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default (now() + interval '30 days'),
  revoked     boolean not null default false
);

create index if not exists idx_sessions_user on public.sessions (user_id);
create index if not exists idx_sessions_expiry on public.sessions (expires_at);

-- ------------------------------------------------------------
-- AUTH FUNCTIONS
-- These are the ONLY places passwords are touched. They run
-- with SECURITY DEFINER so the anon/auth API roles can call
-- them via RPC without ever seeing other users' hashes.
-- ------------------------------------------------------------

-- Register a new user. Raises an exception if name already exists.
create or replace function public.register_user(
  p_name text,
  p_password text
) returns table (id uuid, name text, token uuid) as $$
declare
  v_user_id uuid;
  v_token uuid;
begin
  if p_name is null or length(trim(p_name)) = 0 then
    raise exception 'NAME_REQUIRED';
  end if;

  if p_password is null or length(p_password) < 6 then
    raise exception 'PASSWORD_TOO_SHORT';
  end if;

  if exists (select 1 from public.users u where lower(u.name) = lower(trim(p_name))) then
    raise exception 'NAME_TAKEN';
  end if;

  insert into public.users (name, password_hash)
  values (trim(p_name), crypt(p_password, gen_salt('bf', 12)))
  returning users.id into v_user_id;

  insert into public.sessions (user_id)
  values (v_user_id)
  returning sessions.token into v_token;

  return query select v_user_id, trim(p_name), v_token;
end;
$$ language plpgsql security definer;

-- Log in an existing user. Raises an exception on bad credentials
-- or disabled account. Updates last_login_at and issues a new session.
create or replace function public.login_user(
  p_name text,
  p_password text
) returns table (id uuid, name text, token uuid, is_admin boolean) as $$
declare
  v_user record;
  v_token uuid;
begin
  select * into v_user from public.users u where lower(u.name) = lower(trim(p_name));

  if v_user is null then
    raise exception 'INVALID_CREDENTIALS';
  end if;

  if v_user.password_hash <> crypt(p_password, v_user.password_hash) then
    raise exception 'INVALID_CREDENTIALS';
  end if;

  if v_user.is_disabled then
    raise exception 'ACCOUNT_DISABLED';
  end if;

  update public.users set last_login_at = now() where users.id = v_user.id;

  insert into public.sessions (user_id)
  values (v_user.id)
  returning sessions.token into v_token;

  return query select v_user.id, v_user.name, v_token, v_user.is_admin;
end;
$$ language plpgsql security definer;

-- Validate a session token. Returns the associated user_id if valid,
-- otherwise raises. The service layer calls this on every app load
-- to silently restore a session, and the RLS layer uses the same
-- logic (see 003) to authorize per-request.
create or replace function public.validate_session(p_token uuid)
returns table (user_id uuid, is_admin boolean) as $$
declare
  v_session record;
  v_user record;
begin
  select * into v_session from public.sessions s
    where s.token = p_token and s.revoked = false and s.expires_at > now();

  if v_session is null then
    raise exception 'SESSION_INVALID';
  end if;

  select * into v_user from public.users u where u.id = v_session.user_id;

  if v_user is null or v_user.is_disabled then
    raise exception 'SESSION_INVALID';
  end if;

  return query select v_user.id, v_user.is_admin;
end;
$$ language plpgsql security definer;

-- Logout: revoke a session token.
create or replace function public.logout_user(p_token uuid)
returns void as $$
begin
  update public.sessions set revoked = true where token = p_token;
end;
$$ language plpgsql security definer;

-- Change password (requires current password to verify identity).
create or replace function public.change_password(
  p_user_id uuid,
  p_old_password text,
  p_new_password text
) returns void as $$
declare
  v_hash text;
begin
  select password_hash into v_hash from public.users where id = p_user_id;

  if v_hash is null or v_hash <> crypt(p_old_password, v_hash) then
    raise exception 'INVALID_CREDENTIALS';
  end if;

  if p_new_password is null or length(p_new_password) < 6 then
    raise exception 'PASSWORD_TOO_SHORT';
  end if;

  update public.users
    set password_hash = crypt(p_new_password, gen_salt('bf', 12))
    where id = p_user_id;
end;
$$ language plpgsql security definer;

-- Admin-only: force-reset a user's password without knowing the old one.
-- Authorization (caller must be admin) is enforced in 003_rls via a
-- guard at the top of this function.
create or replace function public.admin_reset_password(
  p_admin_id uuid,
  p_target_user_id uuid,
  p_new_password text
) returns void as $$
declare
  v_is_admin boolean;
begin
  select is_admin into v_is_admin from public.users where id = p_admin_id;

  if v_is_admin is not true then
    raise exception 'NOT_AUTHORIZED';
  end if;

  if p_new_password is null or length(p_new_password) < 6 then
    raise exception 'PASSWORD_TOO_SHORT';
  end if;

  update public.users
    set password_hash = crypt(p_new_password, gen_salt('bf', 12))
    where id = p_target_user_id;
end;
$$ language plpgsql security definer;
