// frontend/src/components/ProtectedRoute.jsx
import { Navigate } from 'react-router-dom'
import { getSession } from '../api/auth.js'

export default function ProtectedRoute({ children }) {
  const session = getSession()
  if (!session) {
    return <Navigate to="/login" replace />
  }
  return children
}