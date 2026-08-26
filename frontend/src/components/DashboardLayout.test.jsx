// frontend/src/components/DashboardLayout.test.jsx
//
// Tests the role-based sidebar filtering built into DashboardLayout —
// verifying each of the three roles sees exactly the tabs it should,
// matching the backend's require_role(...) permissions exactly.

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import DashboardLayout from './DashboardLayout.jsx'

vi.mock('../api/auth.js', () => ({
  getSession: vi.fn(),
  clearSession: vi.fn(),
}))
vi.mock('../api/client.js', () => ({
  default: { get: vi.fn(() => Promise.resolve({ data: [] })) },
}))

import { getSession } from '../api/auth.js'

function renderAs(role) {
  getSession.mockReturnValue({
    token: 'fake-token',
    user: { full_name: 'Test User', role },
  })
  return render(
    <MemoryRouter initialEntries={['/dashboard']}>
      <Routes>
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<div>Overview content</div>} />
        </Route>
      </Routes>
    </MemoryRouter>
  )
}

describe('DashboardLayout — role-based sidebar visibility', () => {
  beforeEach(() => vi.clearAllMocks())

  it('Inspector sees Overview, Predictions, Action Queue, Profile — not Analytics, Catalog, Settings', () => {
    renderAs('inspector')
    expect(screen.getByText('Overview')).toBeInTheDocument()
    expect(screen.getByText('Predictions')).toBeInTheDocument()
    expect(screen.getByText('Action Queue')).toBeInTheDocument()
    expect(screen.getByText('Profile')).toBeInTheDocument()

    expect(screen.queryByText('Analytics')).not.toBeInTheDocument()
    expect(screen.queryByText('Catalog')).not.toBeInTheDocument()
    expect(screen.queryByText('Settings')).not.toBeInTheDocument()
  })

  it('Manager sees Action Queue, Analytics, Catalog — not Predictions or Settings', () => {
    renderAs('manager')
    expect(screen.getByText('Overview')).toBeInTheDocument()
    expect(screen.getByText('Action Queue')).toBeInTheDocument()
    expect(screen.getByText('Analytics')).toBeInTheDocument()
    expect(screen.getByText('Catalog')).toBeInTheDocument()
    expect(screen.getByText('Profile')).toBeInTheDocument()

    expect(screen.queryByText('Predictions')).not.toBeInTheDocument()
    expect(screen.queryByText('Settings')).not.toBeInTheDocument()
  })

  it('Admin sees Catalog, Settings — not Predictions, Action Queue, or Analytics', () => {
    renderAs('admin')
    expect(screen.getByText('Overview')).toBeInTheDocument()
    expect(screen.getByText('Catalog')).toBeInTheDocument()
    expect(screen.getByText('Settings')).toBeInTheDocument()
    expect(screen.getByText('Profile')).toBeInTheDocument()

    expect(screen.queryByText('Predictions')).not.toBeInTheDocument()
    expect(screen.queryByText('Action Queue')).not.toBeInTheDocument()
    expect(screen.queryByText('Analytics')).not.toBeInTheDocument()
  })

  it('Every role always sees Overview and Profile', () => {
    for (const role of ['inspector', 'manager', 'admin']) {
      const { unmount } = renderAs(role)
      expect(screen.getByText('Overview')).toBeInTheDocument()
      expect(screen.getByText('Profile')).toBeInTheDocument()
      unmount()
    }
  })
})
