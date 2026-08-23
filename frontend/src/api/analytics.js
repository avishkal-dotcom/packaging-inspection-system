// frontend/src/api/analytics.js
import api from './client.js'

export async function getDefectsByType() {
  const res = await api.get('/analytics/defects-by-type')
  return res.data
}

export async function getInspectionsOverTime() {
  const res = await api.get('/analytics/inspections-over-time')
  return res.data
}

export async function getModelModeSummary() {
  const res = await api.get('/analytics/model-mode-summary')
  return res.data
}

export async function getSupplierRisk() {
  const res = await api.get('/analytics/supplier-risk')
  return res.data
}