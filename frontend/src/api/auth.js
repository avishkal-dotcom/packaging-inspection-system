// frontend/src/api/auth.js
import api from './client.js'

export function saveSession(token, user) {
  localStorage.setItem('access_token', token)
  localStorage.setItem('user', JSON.stringify(user))
}

export function getSession() {
  const token = localStorage.getItem('access_token')
  const user = localStorage.getItem('user')
  if (!token || !user) return null
  return { token, user: JSON.parse(user) }
}

export function clearSession() {
  localStorage.removeItem('access_token')
  localStorage.removeItem('user')
}

export async function registerUser({ fullName, email, password, role }) {
  const res = await api.post('/auth/register', {
    full_name: fullName,
    email,
    password,
    role,
  })
  return res.data
}

export async function loginUser({ email, password }) {
  const res = await api.post('/auth/login', { email, password })
  return res.data
}