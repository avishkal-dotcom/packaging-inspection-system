// frontend/src/pages/auth/LoginPage.jsx
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Mail, Lock, ArrowRight, Loader2 } from 'lucide-react'
import AuthLayout from '../../components/AuthLayout.jsx'
import { loginUser, saveSession } from '../../api/auth.js'

export default function LoginPage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.email || !form.password) {
      setError('Enter both email and password to continue.')
      return
    }

    setLoading(true)
    try {
      const data = await loginUser(form)
      saveSession(data.access_token, data.user)
      navigate('/dashboard')
    } catch (err) {
      const detail = err.response?.data?.detail
      setError(detail || 'Login failed. Check the backend server is running.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <p className="font-mono text-xs text-teal tracking-widest uppercase mb-2">
        Sign in
      </p>
      <h2 className="font-display text-2xl font-bold text-ink mb-8">
        Welcome back
      </h2>

      <form onSubmit={handleSubmit} className="space-y-4">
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
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-line bg-white
                         text-sm focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal
                         transition"
            />
          </div>
        </div>

        {error && (
          <p className="text-critical text-sm bg-critical/10 border border-critical/20 rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full flex items-center justify-center gap-2 bg-ink text-white
                     rounded-lg py-2.5 text-sm font-medium hover:bg-teal transition
                     group disabled:opacity-60"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Signing in...
            </>
          ) : (
            <>
              Sign in
              <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
            </>
          )}
        </button>
      </form>

      <p className="text-sm text-muted mt-6 text-center">
        Don't have an account?{' '}
        <Link to="/register" className="text-teal font-medium hover:underline">
          Create one
        </Link>
      </p>
    </AuthLayout>
  )
}