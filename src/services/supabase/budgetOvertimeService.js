import { supabase } from './client'

// ---------- Budgets ----------

export async function upsertBudget(token, { category, month, limit }) {
  const { data, error } = await supabase.rpc('upsert_budget', {
    p_token: token, p_category: category, p_month: month, p_limit: limit,
  })
  if (error) throw error
  return data
}

export async function deleteBudget(token, id) {
  const { error } = await supabase.rpc('delete_budget', { p_token: token, p_id: id })
  if (error) throw error
}

export async function listBudgetsWithProgress(token, month) {
  const { data, error } = await supabase.rpc('list_budgets_with_progress', {
    p_token: token, p_month: month,
  })
  if (error) throw error
  return data || []
}

// ---------- Overtime ----------

export async function addOvertime(token, { date, hours, reason }) {
  const { data, error } = await supabase.rpc('add_overtime', {
    p_token: token, p_date: date, p_hours: hours, p_reason: reason,
  })
  if (error) throw error
  return data
}

export async function updateOvertime(token, id, { date, hours, reason }) {
  const { data, error } = await supabase.rpc('update_overtime', {
    p_token: token, p_id: id, p_date: date, p_hours: hours, p_reason: reason,
  })
  if (error) throw error
  return data
}

export async function deleteOvertime(token, id) {
  const { error } = await supabase.rpc('delete_overtime', { p_token: token, p_id: id })
  if (error) throw error
}

export async function listOvertime(token, { month, page = 1, pageSize = 20 } = {}) {
  const { data, error } = await supabase.rpc('list_overtime', {
    p_token: token, p_month: month || null, p_page: page, p_page_size: pageSize,
  })
  if (error) throw error
  const rows = data || []
  const totalCount = rows.length > 0 ? Number(rows[0].total_count) : 0
  return { rows, totalCount }
}

export async function getOvertimeSummary(token, month) {
  const { data, error } = await supabase.rpc('overtime_summary', {
    p_token: token, p_month: month,
  })
  if (error) throw error
  return Array.isArray(data) ? data[0] : data
}
