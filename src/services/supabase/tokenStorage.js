// Local storage helpers for the custom session token.
// Token is an opaque UUID issued by login_user()/register_user() RPCs.
// It is NOT a JWT and carries no claims of its own — every server-side
// function re-validates it against the sessions table on every call,
// so a stolen token can be revoked instantly server-side via logout_user
// or by an admin disabling the account.

const TOKEN_KEY = 'finlytics_session_token'

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  }
}

export function clearStoredToken() {
  localStorage.removeItem(TOKEN_KEY)
}
