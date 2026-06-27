import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { FiUser, FiLock } from 'react-icons/fi'
import AuthLayout from '../components/layout/AuthLayout'
import { FormField, Input } from '../components/common/Input'
import Button from '../components/common/Button'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  function validate() {
    const e = {}
    if (!name.trim()) e.name = 'Please enter your name.'
    if (!password) e.password = 'Please enter your password.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(ev) {
    ev.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      await login(name.trim(), password)
      toast.success('Welcome back!')
      navigate('/')
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to continue managing your finances.">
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
        <FormField label="Password" error={errors.password} required>
          <Input
            icon={<FiLock />}
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </FormField>
        <Button type="submit" fullWidth loading={loading}>Log In</Button>
      </form>
      <p className="auth-switch">
        Don't have an account?
        <Link to="/register" className="auth-switch-link">Create one</Link>
      </p>
    </AuthLayout>
  )
}
