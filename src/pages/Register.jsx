import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { FiUser, FiLock, FiClock } from 'react-icons/fi'
import AuthLayout from '../components/layout/AuthLayout'
import { FormField, Input } from '../components/common/Input'
import Button from '../components/common/Button'
import { useAuth } from '../context/AuthContext'
import { updateProfile } from '../services/supabase/appService'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [overtimeRate, setOvertimeRate] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  function validate() {
    const e = {}
    if (!name.trim()) e.name = 'Please enter your full name.'
    if (!password || password.length < 6) e.password = 'Password must be at least 6 characters.'
    if (password !== confirmPassword) e.confirmPassword = 'Passwords do not match.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const result = await register(name.trim(), password)
      // Overtime rate is optional at registration; save it if provided.
      if (overtimeRate && Number(overtimeRate) > 0) {
        try {
          await updateProfile(result.token, { overtimeRate: Number(overtimeRate) })
        } catch {
          // non-fatal — user can set this later in Settings
        }
      }
      toast.success('Account created! Welcome to Finlytics.')
      navigate('/')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Create your account" subtitle="Just your name and a password — that's it.">
      <form onSubmit={handleSubmit}>
        <FormField label="Full Name" error={errors.name} required>
          <Input
            icon={<FiUser />}
            placeholder="e.g. Muhammad Furqan"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="username"
          />
        </FormField>
        <FormField label="Password" error={errors.password} required hint="At least 6 characters">
          <Input
            icon={<FiLock />}
            type="password"
            placeholder="Create a password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="new-password"
          />
        </FormField>
        <FormField label="Confirm Password" error={errors.confirmPassword} required>
          <Input
            icon={<FiLock />}
            type="password"
            placeholder="Re-enter your password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
          />
        </FormField>
        <FormField
          label="Overtime Pay per Hour (optional)"
          hint="Used to automatically calculate your overtime earnings. You can set or change this later in Settings."
        >
          <Input
            icon={<FiClock />}
            type="number"
            min="0"
            step="0.01"
            placeholder="e.g. 250"
            value={overtimeRate}
            onChange={(e) => setOvertimeRate(e.target.value)}
          />
        </FormField>
        <Button type="submit" fullWidth loading={loading}>Create Account</Button>
      </form>
      <p className="auth-switch">
        Already have an account?
        <Link to="/login" className="auth-switch-link">Log in</Link>
      </p>
    </AuthLayout>
  )
}
