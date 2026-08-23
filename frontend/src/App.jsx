// frontend/src/App.jsx
import { Routes, Route, Navigate } from 'react-router-dom'
import LoginPage from './pages/auth/LoginPage.jsx'
import RegisterPage from './pages/auth/RegisterPage.jsx'
import DashboardLayout from './components/DashboardLayout.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import OverviewPage from './pages/dashboard/OverviewPage.jsx'
import PredictionsPage from './pages/dashboard/PredictionsPage.jsx'
import InspectionDetailPage from './pages/dashboard/InspectionDetailPage.jsx'
import SettingsPage from './pages/dashboard/SettingsPage.jsx'
import ProfilePage from './pages/dashboard/ProfilePage.jsx'
import CatalogPage from './pages/dashboard/CatalogPage.jsx'
import AnalyticsPage from './pages/dashboard/AnalyticsPage.jsx'
import ActionQueuePage from './pages/dashboard/ActionQueuePage.jsx'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<OverviewPage />} />
        <Route path="predictions" element={<PredictionsPage />} />
        <Route path="inspections/:id" element={<InspectionDetailPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="analytics" element={<AnalyticsPage />} />
        <Route path="queue" element={<ActionQueuePage />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default App