// frontend/src/api/disposition.js
import api from './client.js'

export async function updateDisposition(inspectionId, { disposition, dispositionBy, notes }) {
  const res = await api.put(`/inspections/${inspectionId}/disposition`, {
    disposition,
    disposition_by: dispositionBy,
    disposition_notes: notes,
  })
  return res.data
}

export function getNcrPdfUrl(inspectionId) {
  return `http://127.0.0.1:8000/inspections/${inspectionId}/ncr-pdf`
}