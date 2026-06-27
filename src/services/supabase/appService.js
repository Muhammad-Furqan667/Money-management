import { supabase } from './client'

// ---------- Dashboard ----------

export async function getDashboardSummary(token, month) {
  const { data, error } = await supabase.rpc('dashboard_summary', { p_token: token, p_month: month })
  if (error) throw error
  return Array.isArray(data) ? data[0] : data
}

export async function getDashboardRecentExpenses(token, limit = 5) {
  const { data, error } = await supabase.rpc('dashboard_recent_expenses', { p_token: token, p_limit: limit })
  if (error) throw error
  return data || []
}

export async function getDashboardUpcomingLoanDues(token, limit = 5) {
  const { data, error } = await supabase.rpc('dashboard_upcoming_loan_dues', { p_token: token, p_limit: limit })
  if (error) throw error
  return data || []
}

export async function getDashboardRecentGroceryLists(token, limit = 5) {
  const { data, error } = await supabase.rpc('dashboard_recent_grocery_lists', { p_token: token, p_limit: limit })
  if (error) throw error
  return data || []
}

// ---------- Monthly History ----------

export async function snapshotMonth(token, month) {
  const { data, error } = await supabase.rpc('snapshot_month', { p_token: token, p_month: month })
  if (error) throw error
  return data
}

export async function listMonthlyHistory(token) {
  const { data, error } = await supabase.rpc('list_monthly_history', { p_token: token })
  if (error) throw error
  return data || []
}

// ---------- Global Search ----------

export async function globalSearch(token, query) {
  const { data, error } = await supabase.rpc('global_search', { p_token: token, p_query: query })
  if (error) throw error
  return data || []
}

// ---------- Profile / Settings ----------

export async function getProfile(token) {
  const { data, error } = await supabase.rpc('get_profile', { p_token: token })
  if (error) throw error
  return Array.isArray(data) ? data[0] : data
}

export async function updateProfile(token, { name, currency, salary, overtimeRate }) {
  const { error } = await supabase.rpc('update_profile', {
    p_token: token, p_name: name || null, p_currency: currency || null,
    p_salary: salary ?? null, p_overtime_rate: overtimeRate ?? null,
  })
  if (error) throw error
}

export async function updateTheme(token, theme) {
  const { error } = await supabase.rpc('update_theme', { p_token: token, p_theme: theme })
  if (error) throw error
}
