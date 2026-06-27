import { supabase } from './client'

export const INCOME_CATEGORIES = ['Salary', 'Bonus', 'Freelance', 'Business', 'Other']

export const EXPENSE_CATEGORIES = [
  'Petrol', 'Grocery', 'Food', 'Rent', 'Electricity', 'Water', 'Gas',
  'Internet', 'Mobile', 'Medical', 'Education', 'Shopping',
  'Entertainment', 'Family', 'Other',
]

function unwrapList(data) {
  const rows = data || []
  const totalCount = rows.length > 0 ? Number(rows[0].total_count) : 0
  return { rows, totalCount }
}

// ---------- Income ----------

export async function addIncome(token, { amount, category, date, note }) {
  const { data, error } = await supabase.rpc('add_income', {
    p_token: token, p_amount: amount, p_category: category, p_date: date, p_note: note,
  })
  if (error) throw error
  return data
}

export async function updateIncome(token, id, { amount, category, date, note }) {
  const { data, error } = await supabase.rpc('update_income', {
    p_token: token, p_id: id, p_amount: amount, p_category: category, p_date: date, p_note: note,
  })
  if (error) throw error
  return data
}

export async function deleteIncome(token, id) {
  const { error } = await supabase.rpc('delete_income', { p_token: token, p_id: id })
  if (error) throw error
}

export async function listIncomes(token, { search, category, month, page = 1, pageSize = 20 } = {}) {
  const { data, error } = await supabase.rpc('list_incomes', {
    p_token: token,
    p_search: search || null,
    p_category: category || null,
    p_month: month || null,
    p_page: page,
    p_page_size: pageSize,
  })
  if (error) throw error
  return unwrapList(data)
}

// ---------- Expense ----------

export async function addExpense(token, { amount, category, date, note }) {
  const { data, error } = await supabase.rpc('add_expense', {
    p_token: token, p_amount: amount, p_category: category, p_date: date, p_note: note,
  })
  if (error) throw error
  return data
}

export async function updateExpense(token, id, { amount, category, date, note }) {
  const { data, error } = await supabase.rpc('update_expense', {
    p_token: token, p_id: id, p_amount: amount, p_category: category, p_date: date, p_note: note,
  })
  if (error) throw error
  return data
}

export async function deleteExpense(token, id) {
  const { error } = await supabase.rpc('delete_expense', { p_token: token, p_id: id })
  if (error) throw error
}

export async function listExpenses(token, { search, category, month, page = 1, pageSize = 20 } = {}) {
  const { data, error } = await supabase.rpc('list_expenses', {
    p_token: token,
    p_search: search || null,
    p_category: category || null,
    p_month: month || null,
    p_page: page,
    p_page_size: pageSize,
  })
  if (error) throw error
  return unwrapList(data)
}
