// frontend/src/pages/auth/RegisterPage.jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { User, Mail, Lock, Building2, ArrowRight, ChevronDown } from 'lucide-react'
import AuthLayout from '../../components/AuthLayout.jsx'
import { registerUser, saveSession } from '../../api/auth.js'

const ROLES = [
  { value: 'inspector', label: 'QC Inspector' },
  { value: 'manager',   label: 'QC Manager' },
  { value: 'admin',     label: 'System Admin' },
]

export default function RegisterPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'inspector',
  })
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
  e.preventDefault()
  setError('')

  if (!form.fullName || !form.email || !form.password) {
    setError('Please fill in all required fields.')
    return
  }
  if (form.password !== form.confirmPassword) {
    setError('Passwords do not match.')
    return
  }
  if (form.password.length < 8) {
    setError('Password must be at least 8 characters.')
    return
  }

  try {
    const data = await registerUser(form)
    saveSession(data.access_token, data.user)
    navigate('/dashboard')
  } catch (err) {
    const detail = err.response?.data?.detail
    setError(detail || 'Registration failed. Check the backend server is running.')
  }
}

  return (
    <AuthLayout>
      <p className="font-mono text-xs text-teal tracking-widest uppercase mb-2">
        Create account
      </p>
      <h2 className="font-display text-2xl font-bold text-ink mb-8">
        Join your QC team
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">

        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">
            Full name
          </label>
          <div className="relative">
            <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Avishka Jayasingha"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-line bg-white
                         text-sm focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal
                         transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">
            Work email
          </label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@company.com"
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-line bg-white
                         text-sm focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal
                         transition"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">
            Role
          </label>
          <div className="relative">
            <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
            <select
              name="role"
              value={form.role}
              onChange={handleChange}
              className="w-full pl-10 pr-9 py-2.5 rounded-lg border border-line bg-white
                         text-sm focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal
                         transition appearance-none"
            >
              {ROLES.map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-line bg-white
                           text-sm focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal
                           transition"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">
              Confirm
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                type="password"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-line bg-white
                           text-sm focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal
                           transition"
              />
            </div>
          </div>
        </div>

        {error && (
          <p className="text-critical text-sm bg-critical/10 border border-critical/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          className="w-full flex items-center justify-center gap-2 bg-ink text-white
                     rounded-lg py-2.5 text-sm font-medium hover:bg-teal transition group"
        >
          Create account
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </form>

      <p className="text-sm text-muted mt-6 text-center">
        Already have an account?{' '}
        <Link to="/login" className="text-teal font-medium hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}