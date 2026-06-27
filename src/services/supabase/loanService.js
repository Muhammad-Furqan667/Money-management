import { supabase } from './client'

// ---------- Loans Given (money lent) ----------

export async function addLoanGiven(token, { person, phone, amount, date, due, reason, notes }) {
  const { data, error } = await supabase.rpc('add_loan_given', {
    p_token: token, p_person: person, p_phone: phone || null, p_amount: amount,
    p_date: date, p_due: due || null, p_reason: reason || null, p_notes: notes || null,
  })
  if (error) throw error
  return data
}

export async function addLoanGivenPayment(token, loanId, { amount, date, note }) {
  const { data, error } = await supabase.rpc('add_loan_given_payment', {
    p_token: token, p_loan_id: loanId, p_amount: amount, p_date: date, p_note: note || null,
  })
  if (error) throw error
  return data
}

export async function deleteLoanGiven(token, id) {
  const { error } = await supabase.rpc('delete_loan_given', { p_token: token, p_id: id })
  if (error) throw error
}

export async function listLoansGiven(token, { status, search } = {}) {
  const { data, error } = await supabase.rpc('list_loans_given', {
    p_token: token, p_status: status || null, p_search: search || null,
  })
  if (error) throw error
  return data || []
}

export async function getLoanGivenPayments(token, loanId) {
  const { data, error } = await supabase.rpc('get_loan_given_payments', {
    p_token: token, p_loan_id: loanId,
  })
  if (error) throw error
  return data || []
}

// ---------- Loans Taken (money borrowed) ----------

export async function addLoanTaken(token, { person, phone, amount, date, due, reason, notes }) {
  const { data, error } = await supabase.rpc('add_loan_taken', {
    p_token: token, p_person: person, p_phone: phone || null, p_amount: amount,
    p_date: date, p_due: due || null, p_reason: reason || null, p_notes: notes || null,
  })
  if (error) throw error
  return data
}

export async function addLoanTakenPayment(token, loanId, { amount, date, note }) {
  const { data, error } = await supabase.rpc('add_loan_taken_payment', {
    p_token: token, p_loan_id: loanId, p_amount: amount, p_date: date, p_note: note || null,
  })
  if (error) throw error
  return data
}

export async function deleteLoanTaken(token, id) {
  const { error } = await supabase.rpc('delete_loan_taken', { p_token: token, p_id: id })
  if (error) throw error
}

export async function listLoansTaken(token, { status, search } = {}) {
  const { data, error } = await supabase.rpc('list_loans_taken', {
    p_token: token, p_status: status || null, p_search: search || null,
  })
  if (error) throw error
  return data || []
}

export async function getLoanTakenPayments(token, loanId) {
  const { data, error } = await supabase.rpc('get_loan_taken_payments', {
    p_token: token, p_loan_id: loanId,
  })
  if (error) throw error
  return data || []
}
