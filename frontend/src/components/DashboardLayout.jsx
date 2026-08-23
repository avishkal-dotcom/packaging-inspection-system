// frontend/src/components/DashboardLayout.jsx
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutGrid, ScanSearch, Settings, UserCircle,
  ShieldCheck, LogOut, Bell, ChevronDown, Package,
  BarChart3, AlertOctagon
} from 'lucide-react'
import { useState, useEffect } from 'react'
import { clearSession, getSession } from '../api/auth.js'
import api from '../api/client.js'

// Role visibility mirrors the backend's require_role(...) permissions
// exactly (see analyze.py, inspections.py, analytics.py, settings.py,
// items.py, suppliers.py) — a tab is only shown if that role can
// actually do something useful on the page it leads to.
const NAV_ITEMS = [
  { to: '/dashboard',             icon: LayoutGrid,   label: 'Overview',     roles: ['inspector', 'manager', 'admin'] },
  { to: '/dashboard/predictions', icon: ScanSearch,   label: 'Predictions',  roles: ['inspector'] },
  { to: '/dashboard/queue',       icon: AlertOctagon, label: 'Action Queue', roles: ['inspector', 'manager'] },
  { to: '/dashboard/analytics',   icon: BarChart3,    label: 'Analytics',    roles: ['manager'] },
  { to: '/dashboard/catalog',     icon: Package,      label: 'Catalog',      roles: ['manager', 'admin'] },
  { to: '/dashboard/settings',    icon: Settings,     label: 'Settings',     roles: ['admin'] },
  { to: '/dashboard/profile',     icon: UserCircle,   label: 'Profile',      roles: ['inspector', 'manager', 'admin'] },
]

export default function DashboardLayout() {
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [pendingCount, setPendingCount] = useState(0)
  const session = getSession()
  const role = session?.user?.role

  const visibleNavItems = NAV_ITEMS.filter(item => item.roles.includes(role))
  const canSeeQueue = role === 'inspector' || role === 'manager'

  useEffect(() => {
    // Only managers can call /inspections/pending/queue (backend now
    // enforces this) — skip the request entirely for other roles
    // rather than firing it and quietly eating a 403 every page load.
    if (!canSeeQueue) return

    api.get('/inspections/pending/queue')
      .then(res => setPendingCount(res.data.length))
      .catch(() => {})
  }, [canSeeQueue])

  const handleLogout = () => {
    clearSession()
    navigate('/login')
  }

  const initials = session?.user?.full_name
    ? session.user.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : '—'

  return (
    <div className="h-screen flex bg-paper overflow-hidden">

      {/* ── Sidebar — fixed, never scrolls ── */}
      <aside className="w-64 bg-ink flex flex-col shrink-0 h-screen overflow-hidden">
        <div className="flex items-center gap-3 px-6 h-16 border-b border-white/10 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-teal/20 border border-teal/40 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4 text-teal" strokeWidth={2} />
          </div>
          <span className="font-display font-semibold text-white text-sm tracking-tight">
            Inspecta<span className="text-teal">AI</span>
          </span>
        </div>

        <nav className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
          {visibleNavItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/dashboard'}
              className={({ isActive }) =>
                `flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition
                 ${isActive
                   ? 'bg-teal/15 text-teal border border-teal/30'
                   : 'text-white/60 hover:text-white hover:bg-white/5 border border-transparent'}`
              }
            >
              <span className="flex items-center gap-3">
                <Icon className="w-4 h-4" strokeWidth={2} />
                {label}
              </span>
              {label === 'Action Queue' && pendingCount > 0 && (
                <span className="bg-critical text-white text-xs font-semibold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                  {pendingCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="px-3 pb-6 shrink-0">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium
                       text-white/50 hover:text-critical hover:bg-critical/10 transition w-full"
          >
            <LogOut className="w-4 h-4" strokeWidth={2} />
            Sign out
          </button>
        </div>
      </aside>

      {/* ── Main content area ── */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">

        <header className="h-16 bg-white border-b border-line flex items-center justify-between px-8 shrink-0">
          <div className="font-mono text-xs text-muted">
            Goods Receiving Station &middot; Line 01
          </div>

          <div className="flex items-center gap-4">
            {canSeeQueue && (
              <>
                <button
                  onClick={() => navigate('/dashboard/queue')}
                  className="relative text-muted hover:text-ink transition"
                >
                  <Bell className="w-5 h-5" strokeWidth={1.75} />
                  {pendingCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-critical rounded-full" />
                  )}
                </button>

                <div className="w-px h-6 bg-line" />
              </>
            )}

            <button
              onClick={() => setMenuOpen(!menuOpen)}
              className="flex items-center gap-2 group"
            >
              <div className="w-8 h-8 rounded-full bg-teal/10 border border-teal/30 flex items-center justify-center">
                <span className="text-teal text-xs font-semibold">{initials}</span>
              </div>
              <span className="text-sm font-medium text-ink">{session?.user?.full_name || 'User'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-muted group-hover:text-ink transition" />
            </button>
          </div>
        </header>

        {/* Only this region scrolls */}
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}