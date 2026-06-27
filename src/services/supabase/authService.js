import { supabase } from './client'

// Friendly error messages mapped from the Postgres exceptions raised
// in 001_extensions_and_auth.sql. Supabase surfaces RAISE EXCEPTION
// messages inside error.message, often prefixed/suffixed with extra
// Postgres detail, so we match on substring.
function mapAuthError(error) {
  const msg = error?.message || ''
  if (msg.includes('NAME_TAKEN')) return 'That name is already taken. Try another.'
  if (msg.includes('NAME_REQUIRED')) return 'Please enter your full name.'
  if (msg.includes('PASSWORD_TOO_SHORT')) return 'Password must be at least 6 characters.'
  if (msg.includes('INVALID_CREDENTIALS')) return 'Incorrect name or password.'
  if (msg.includes('ACCOUNT_DISABLED')) return 'This account has been disabled. Contact support.'
  if (msg.includes('SESSION_INVALID')) return 'Your session has expired. Please log in again.'
  return 'Something went wrong. Please try again.'
}

export async function registerUser(name, password) {
  const { data, error } = await supabase.rpc('register_user', {
    p_name: name,
    p_password: password,
  })
  if (error) throw new Error(mapAuthError(error))
  const row = Array.isArray(data) ? data[0] : data
  return { id: row.id, name: row.name, token: row.token, isAdmin: false }
}

export async function loginUser(name, password) {
  const { data, error } = await supabase.rpc('login_user', {
    p_name: name,
    p_password: password,
  })
  if (error) throw new Error(mapAuthError(error))
  const row = Array.isArray(data) ? data[0] : data
  return { id: row.id, name: row.name, token: row.token, isAdmin: row.is_admin }
}

export async function validateSession(token) {
  const { data, error } = await supabase.rpc('validate_session', { p_token: token })
  if (error) throw new Error(mapAuthError(error))
  const row = Array.isArray(data) ? data[0] : data
  return { userId: row.user_id, isAdmin: row.is_admin }
}

export async function logoutUser(token) {
  const { error } = await supabase.rpc('logout_user', { p_token: token })
  if (error) throw new Error(mapAuthError(error))
}

export async function changePassword(token, oldPassword, newPassword) {
  const { error } = await supabase.rpc('change_password_by_token', {
    p_token: token,
    p_old_password: oldPassword,
    p_new_password: newPassword,
  })
  if (error) throw new Error(mapAuthError(error))
}

export { mapAuthError }
