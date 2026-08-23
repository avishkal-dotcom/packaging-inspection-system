// frontend/src/pages/dashboard/ProfilePage.jsx
import { useState } from 'react'
import { Camera, Mail, Building2, ShieldCheck, Save } from 'lucide-react'
import { getSession } from '../../api/auth.js'

export default function ProfilePage() {
  const session = getSession()

  const [form, setForm] = useState({
    fullName: session?.user?.full_name || '',
    email: session?.user?.email || '',
    role: session?.user?.role || '',
    station: 'Goods Receiving · Line 01',
  })
  const [saved, setSaved] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setSaved(false)
  }

  const handleSave = (e) => {
    e.preventDefault()
    // Placeholder — will PATCH to /users/me in a later step
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  // Build initials from the real name (e.g. "Avishka Jayasingha" → "AJ")
  const initials = form.fullName
    ? form.fullName.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : '—'

  // Role labels for nicer display than raw values like "inspector"
  const ROLE_LABELS = {
    inspector: 'QC Inspector',
    manager: 'QC Manager',
    admin: 'System Admin',
  }
  const roleLabel = ROLE_LABELS[form.role] || form.role

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Profile</h1>
      <p className="text-muted text-sm mb-8">Your account details and inspection identity</p>

      <div className="bg-white border border-line rounded-xl p-6">

        {/* Avatar row */}
        <div className="flex items-center gap-5 mb-8 pb-8 border-b border-line">
          <div className="relative">
            <div className="w-20 h-20 rounded-full bg-teal/10 border-2 border-teal/30 flex items-center justify-center">
              <span className="text-teal text-2xl font-display font-semibold">{initials}</span>
            </div>
            <button className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-ink border-2 border-white
                               flex items-center justify-center hover:bg-teal transition">
              <Camera className="w-3.5 h-3.5 text-white" strokeWidth={2} />
            </button>
          </div>
          <div>
            <p className="font-display font-semibold text-ink">{form.fullName || 'Unnamed user'}</p>
            <div className="flex items-center gap-1.5 mt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-teal" strokeWidth={2} />
              <span className="text-sm text-teal font-medium">{roleLabel}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">Full name</label>
            <input
              type="text"
              name="fullName"
              value={form.fullName}
              onChange={handleChange}
              className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm
                         focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-ink mb-1.5">Work email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={handleChange}
                className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-line bg-white text-sm
                           focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">Role</label>
              <input
                type="text"
                name="role"
                value={roleLabel}
                disabled
                className="w-full px-3 py-2.5 rounded-lg border border-line bg-paper text-sm text-muted"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">Station</label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
                <input
                  type="text"
                  name="station"
                  value={form.station}
                  onChange={handleChange}
                  className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-line bg-white text-sm
                             focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="flex items-center gap-2 bg-ink text-white rounded-lg px-4 py-2.5
                         text-sm font-medium hover:bg-teal transition"
            >
              <Save className="w-4 h-4" />
              Save changes
            </button>
            {saved && (
              <span className="text-sm text-success font-medium">Saved ✓</span>
            )}
          </div>
        </form>
      </div>
    </div>
  )
}