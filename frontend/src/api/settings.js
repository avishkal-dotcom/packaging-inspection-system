// frontend/src/api/settings.js
import api from './client.js'

export async function getSettings() {
  const res = await api.get('/settings/')
  return res.data
}

export async function updateSettings(payload) {
  const res = await api.put('/settings/', payload)
  return res.data
}