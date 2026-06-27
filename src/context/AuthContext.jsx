import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import {
  loginUser, registerUser, logoutUser, validateSession,
} from '../services/supabase/authService'
import { getStoredToken, setStoredToken, clearStoredToken } from '../services/supabase/tokenStorage'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null) // { id, name, token, isAdmin }
  const [loading, setLoading] = useState(true)

  // On first mount, try to silently restore the session from localStorage.
  // This is what gives us "stay logged in across browser restarts".
  useEffect(() => {
    const token = getStoredToken()
    if (!token) {
      setLoading(false)
      return
    }
    validateSession(token)
      .then(({ userId, isAdmin }) => {
        setUser({ id: userId, token, isAdmin, name: null })
      })
      .catch(() => {
        clearStoredToken()
      })
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (name, password) => {
    const result = await loginUser(name, password)
    setStoredToken(result.token)
    setUser(result)
    return result
  }, [])

  const register = useCallback(async (name, password) => {
    const result = await registerUser(name, password)
    setStoredToken(result.token)
    setUser(result)
    return result
  }, [])

  const logout = useCallback(async () => {
    if (user?.token) {
      try {
        await logoutUser(user.token)
      } catch {
        // even if the server call fails, clear the local session
      }
    }
    clearStoredToken()
    setUser(null)
  }, [user])

  const updateUserName = useCallback((newName) => {
    setUser((prev) => (prev ? { ...prev, name: newName } : prev))
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUserName }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
