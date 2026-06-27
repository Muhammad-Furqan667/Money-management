import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { useAuth } from './AuthContext'
import { getProfile } from '../services/supabase/appService'

const AppDataContext = createContext(null)

// Holds profile-level data needed across many screens (currency symbol,
// salary, overtime rate) so we don't refetch it on every page.
export function AppDataProvider({ children }) {
  const { user } = useAuth()
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    if (!user?.token) {
      setProfile(null)
      setProfileLoading(false)
      return
    }
    setProfileLoading(true)
    try {
      const data = await getProfile(user.token)
      setProfile(data)
    } finally {
      setProfileLoading(false)
    }
  }, [user?.token])

  useEffect(() => {
    refreshProfile()
  }, [refreshProfile])

  return (
    <AppDataContext.Provider value={{ profile, profileLoading, refreshProfile }}>
      {children}
    </AppDataContext.Provider>
  )
}

export function useAppData() {
  const ctx = useContext(AppDataContext)
  if (!ctx) throw new Error('useAppData must be used within AppDataProvider')
  return ctx
}
