// frontend/src/api/catalog.js
import api from './client.js'

export async function getItems() {
  const res = await api.get('/items/')
  return res.data
}

export async function createItem({ name, code, materialGroup }) {
  const res = await api.post('/items/', {
    name,
    code,
    material_group: materialGroup,
  })
  return res.data
}

export async function uploadGoldenSample(itemId, file) {
  const formData = new FormData()
  formData.append('image', file)
  const res = await api.post(`/items/${itemId}/golden-sample`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return res.data
}

export async function getSuppliers() {
  const res = await api.get('/suppliers/')
  return res.data
}

export async function createSupplier({ name, code, contact }) {
  const res = await api.post('/suppliers/', { name, code, contact })
  return res.data
}