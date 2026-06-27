import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { FiSave, FiLock, FiSun, FiMoon, FiLogOut } from 'react-icons/fi'
import PageHeader from '../components/common/PageHeader'
import Card from '../components/common/Card'
import { FormField, Input, Select } from '../components/common/Input'
import Button from '../components/common/Button'
import { useAuth } from '../context/AuthContext'
import { useAppData } from '../context/AppDataContext'
import { useTheme } from '../context/ThemeContext'
import { updateProfile, updateTheme } from '../services/supabase/appService'
import { changePassword } from '../services/supabase/authService'
import './Settings.css'

const CURRENCIES = [
  { code: 'PKR', label: 'PKR — Pakistani Rupee' },
  { code: 'USD', label: 'USD — US Dollar' },
  { code: 'EUR', label: 'EUR — Euro' },
  { code: 'GBP', label: 'GBP — British Pound' },
  { code: 'AED', label: 'AED — UAE Dirham' },
  { code: 'SAR', label: 'SAR — Saudi Riyal' },
  { code: 'INR', label: 'INR — Indian Rupee' },
]

export default function Settings() {
  const { user, logout, updateUserName } = useAuth()
  const { profile, refreshProfile } = useAppData()
  const { theme, setTheme } = useTheme()

  const [name, setName] = useState('')
  const [currency, setCurrency] = useState('PKR')
  const [salary, setSalary] = useState('')
  const [overtimeRate, setOvertimeRate] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [changingPw, setChangingPw] = useState(false)
  const [pwError, setPwError] = useState('')

  useEffect(() => {
    if (profile) {
      setName(profile.name || '')
      setCurrency(profile.preferred_currency || 'PKR')
      setSalary(profile.monthly_salary ?? '')
      setOvertimeRate(profile.overtime_rate ?? '')
    }
  }, [profile])

  async function handleSaveProfile(ev) {
    ev.preventDefault()
    setSavingProfile(true)
    try {
      await updateProfile(user.token, {
        name, currency, salary: Number(salary) || 0, overtimeRate: Number(overtimeRate) || 0,
      })
      updateUserName(name)
      await refreshProfile()
      toast.success('Profile updated.')
    } catch (err) {
      toast.error(err.message || 'Failed to update profile.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handleChangePassword(ev) {
    ev.preventDefault()
    setPwError('')
    if (newPassword.length < 6) {
      setPwError('New password must be at least 6 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setPwError('Passwords do not match.')
      return
    }
    setChangingPw(true)
    try {
      await changePassword(user.token, oldPassword, newPassword)
      toast.success('Password changed successfully.')
      setOldPassword(''); setNewPassword(''); setConfirmPassword('')
    } catch (err) {
      setPwError(err.message)
    } finally {
      setChangingPw(false)
    }
  }

  async function handleThemeChange(newTheme) {
    setTheme(newTheme)
    if (user?.token) {
      try {
        await updateTheme(user.token, newTheme)
      } catch {
        // theme still applies locally even if the server sync fails
      }
    }
  }

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your profile, preferences, and account security." />

      <div className="settings-grid">
        <Card>
          <h3 className="settings-section-title">Profile</h3>
          <form onSubmit={handleSaveProfile}>
            <FormField label="Full Name" required>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </FormField>
            <FormField label="Preferred Currency">
              <Select value={currency} onChange={(e) => setCurrency(e.target.value)}>
                {CURRENCIES.map((c) => <option key={c.code} value={c.code}>{c.label}</option>)}
              </Select>
            </FormField>
            <FormField label="Monthly Salary" hint="Used as a reference default; actual income is tracked in the Income module">
              <Input type="number" min="0" step="0.01" value={salary} onChange={(e) => setSalary(e.target.value)} />
            </FormField>
            <FormField label="Overtime Pay per Hour">
              <Input type="number" min="0" step="0.01" value={overtimeRate} onChange={(e) => setOvertimeRate(e.target.value)} />
            </FormField>
            <Button type="submit" icon={<FiSave />} loading={savingProfile}>Save Profile</Button>
          </form>
        </Card>

        <Card>
          <h3 className="settings-section-title">Change Password</h3>
          <form onSubmit={handleChangePassword}>
            <FormField label="Current Password" required>
              <Input type="password" value={oldPassword} onChange={(e) => setOldPassword(e.target.value)} autoComplete="current-password" />
            </FormField>
            <FormField label="New Password" required hint="At least 6 characters">
              <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} autoComplete="new-password" />
            </FormField>
            <FormField label="Confirm New Password" error={pwError} required>
              <Input type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} autoComplete="new-password" />
            </FormField>
            <Button type="submit" icon={<FiLock />} loading={changingPw}>Change Password</Button>
          </form>
        </Card>

        <Card>
          <h3 className="settings-section-title">Appearance</h3>
          <p className="settings-description">Choose how Finlytics looks on your device.</p>
          <div className="settings-theme-toggle">
            <button className={theme === 'light' ? 'settings-theme-active' : ''} onClick={() => handleThemeChange('light')}>
              <FiSun /> Light Mode
            </button>
            <button className={theme === 'dark' ? 'settings-theme-active' : ''} onClick={() => handleThemeChange('dark')}>
              <FiMoon /> Dark Mode
            </button>
          </div>
        </Card>

        <Card>
          <h3 className="settings-section-title">Account</h3>
          <p className="settings-description">Log out of Finlytics on this device.</p>
          <Button variant="danger" icon={<FiLogOut />} onClick={logout}>Log Out</Button>
        </Card>
      </div>
    </div>
  )
}
