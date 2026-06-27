# Finlytics — Personal Finance & Household Management

A full-stack personal finance and household management app: income, expenses,
budgets, overtime tracking, a grocery planner with templates, and a loans
(lent/borrowed) tracker — all built on React + Vite and Supabase/PostgreSQL.

## Stack

- **Frontend:** React (Vite), React Router DOM, Context API, React Icons,
  React Hot Toast, plain CSS (no Tailwind)
- **Backend:** Supabase (PostgreSQL), accessed exclusively through
  SECURITY DEFINER RPC functions

## ⚠️ Important: Custom Authentication

This app does **not** use Supabase's built-in Auth system. Per the original
spec, users register and log in with just a **name** and **password** — no
email. Supabase Auth requires an email/phone identity, so instead this app
implements its own auth layer directly in Postgres:

- Passwords are hashed with **bcrypt** (via the `pgcrypto` extension's
  `crypt()`/`gen_salt('bf', 12)`), never stored in plain text.
- Login issues an opaque **session token** (a UUID) stored in `localStorage`
  on the client and in a `sessions` table on the server, with a 30-day expiry.
- Every single read/write to your data goes through a Postgres function that
  takes this token as a parameter and re-validates it server-side — there is
  no direct table access for the `anon`/`authenticated` roles (see
  `supabase/003_rls_policies.sql` for the full explanation of this design).

**Security note to be upfront about:** because there's no custom backend
server in this stack (everything talks to Supabase directly from the
browser), the session token lives in `localStorage` rather than a secure,
httpOnly cookie. This is a reasonable tradeoff for a personal/household app,
but if you ever deploy this for multiple untrusted users on a shared device,
treat that as a known limitation — a thin Node/Express layer in front of
Supabase would let you move the token into an httpOnly cookie.

## Setup

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com), create a new project, and note
your **Project URL** and **anon public key** (Settings → API).

### 2. Run the database migrations

In the Supabase dashboard, open the **SQL Editor** and run each file in
`supabase/` **in order**, top to bottom:

1. `001_extensions_and_auth.sql` — pgcrypto, users table, sessions, auth functions
2. `002_feature_tables.sql` — all feature tables (income, expenses, budgets, etc.)
3. `003_rls_policies.sql` — locks down direct table access; RPC-only data access
4. `004_income_expense_functions.sql`
5. `005_budget_overtime_settings_functions.sql`
6. `006_grocery_loans_functions.sql`
7. `007_dashboard_history_search_functions.sql`

Each file is idempotent (`create or replace`, `create if not exists`), so
re-running them is safe if you need to apply an update.

### 3. Configure the frontend

```bash
cp .env.example .env
```

Edit `.env` and fill in your Supabase URL and anon key:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-public-key
```

### 4. Install and run

```bash
npm install
npm run dev
```

Open the printed local URL (usually `http://localhost:5173`).

### 5. Build for production

```bash
npm run build
```

Output goes to `dist/`. Deploy it to any static host (Vercel, Netlify,
Cloudflare Pages, etc.) — just make sure the same two environment variables
are configured on your hosting platform.

## Features included

- Custom name + password auth with bcrypt hashing and persistent sessions
- Dashboard with monthly stat cards, recent expenses, upcoming loan dues,
  budget warnings, and recent grocery lists
- Income & Expenses: full CRUD, search, category filters, monthly view, pagination
- Budgets: per-category monthly limits with progress bars and 90%/exceeded alerts
- Overtime tracker: per-hour rate captured at entry time, with monthly/yearly/
  lifetime summaries
- Grocery Planner: lists, items, units, estimated vs actual pricing, templates
  (Monthly/Weekly/Ramadan/Eid presets supported), duplicate, and a
  "convert completed list into a grocery expense" flow
- Loans & Borrowing: separate Money Lent / Money Borrowed sections, partial
  payments, full payment history, automatic status tracking
- Monthly History: permanent month-by-month archive, nothing auto-deletes
- Global Search across income, expenses, grocery lists, and loans
- Settings: profile, currency, overtime rate, password change, light/dark mode

## Explicitly out of scope (by request)

The original spec also requested a hidden Admin Panel and PDF/Excel/CSV
export. Both were intentionally left out of this build to keep scope
focused — the architecture (RPC-gated data access, role flag already present
on the `users` table as `is_admin`) leaves room to add an admin panel later
without restructuring anything.

## Folder structure

```
src/
  assets/
  components/
    common/       Button, Input, Card, Modal, Table, Pagination, etc.
    layout/        Sidebar, Topbar, AppLayout, AuthLayout, ProtectedRoute
    forms/          Feature-specific modal forms
    grocery/, loans/  Feature-specific composite components
  pages/            One file per route
  hooks/
  context/          AuthContext, ThemeContext, AppDataContext
  services/
    supabase/        Supabase client + one service file per feature area
  utils/             formatting helpers
  styles/            CSS variables (design tokens) + global reset
supabase/            SQL migrations, run in numeric order
```
