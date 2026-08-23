// frontend/src/pages/dashboard/CatalogPage.jsx
import { useEffect, useRef, useState } from 'react'
import {
  Package, Truck, Plus, ImagePlus, X, Loader2, CheckCircle2
} from 'lucide-react'
import {
  getItems, createItem, uploadGoldenSample,
  getSuppliers, createSupplier
} from '../../api/catalog.js'
import { getImageUrl } from '../../utils/imageUrl.js'

const MATERIAL_GROUPS = ['flex', 'rigid', 'glass', 'paper']

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-ink/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h3 className="font-display font-semibold text-ink">{title}</h3>
          <button onClick={onClose} className="text-muted hover:text-ink">
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

function AddItemModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', code: '', materialGroup: 'flex' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name || !form.code) {
      setError('Name and code are required.')
      return
    }
    setSaving(true)
    try {
      const item = await createItem(form)
      onCreated(item)
      onClose()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create item.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Add packaging item" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Item name</label>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Perfume Bottle 100ml"
            className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm
                       focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Item code</label>
          <input
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="GLAS-PERF-100"
            className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm font-mono
                       focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Material group</label>
          <select
            value={form.materialGroup}
            onChange={(e) => setForm({ ...form, materialGroup: e.target.value })}
            className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm
                       focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
          >
            {MATERIAL_GROUPS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        {error && <p className="text-critical text-sm">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-ink text-white rounded-lg py-2.5 text-sm font-medium hover:bg-teal transition disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Add item'}
        </button>
      </form>
    </Modal>
  )
}

function AddSupplierModal({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', code: '', contact: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!form.name || !form.code) {
      setError('Name and code are required.')
      return
    }
    setSaving(true)
    try {
      const supplier = await createSupplier(form)
      onCreated(supplier)
      onClose()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not create supplier.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Add supplier" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Supplier name</label>
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="Alpha Packaging (Pvt) Ltd"
            className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm
                       focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Supplier code</label>
          <input
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value })}
            placeholder="SUP-001"
            className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm font-mono
                       focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">Contact (optional)</label>
          <input
            value={form.contact}
            onChange={(e) => setForm({ ...form, contact: e.target.value })}
            placeholder="email or phone"
            className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm
                       focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
          />
        </div>
        {error && <p className="text-critical text-sm">{error}</p>}
        <button
          type="submit"
          disabled={saving}
          className="w-full bg-ink text-white rounded-lg py-2.5 text-sm font-medium hover:bg-teal transition disabled:opacity-60"
        >
          {saving ? 'Saving...' : 'Add supplier'}
        </button>
      </form>
    </Modal>
  )
}

export default function CatalogPage() {
  const [tab, setTab] = useState('items')
  const [items, setItems] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [showItemModal, setShowItemModal] = useState(false)
  const [showSupplierModal, setShowSupplierModal] = useState(false)
  const [uploadingFor, setUploadingFor] = useState(null)
  const fileInputRef = useRef(null)

  const loadData = () => {
    setLoading(true)
    Promise.all([getItems(), getSuppliers()])
      .then(([itemsData, suppliersData]) => {
        setItems(itemsData)
        setSuppliers(suppliersData)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => { loadData() }, [])

  const handleGoldenSampleClick = (itemId) => {
    setUploadingFor(itemId)
    fileInputRef.current?.click()
  }

  const handleFileChosen = async (e) => {
    const file = e.target.files[0]
    if (!file || !uploadingFor) return
    try {
      const updated = await uploadGoldenSample(uploadingFor, file)
      setItems(items.map(i => i.id === updated.id ? updated : i))
    } catch {
      alert('Failed to upload golden sample.')
    } finally {
      setUploadingFor(null)
      e.target.value = ''
    }
  }

  return (
    <div>
      <input type="file" accept="image/*" ref={fileInputRef} onChange={handleFileChosen} className="hidden" />

      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink mb-1">Catalog</h1>
          <p className="text-muted text-sm">Packaging items and suppliers</p>
        </div>
        <button
          onClick={() => tab === 'items' ? setShowItemModal(true) : setShowSupplierModal(true)}
          className="flex items-center gap-2 bg-ink text-white rounded-lg px-4 py-2.5 text-sm font-medium hover:bg-teal transition"
        >
          <Plus className="w-4 h-4" />
          {tab === 'items' ? 'Add item' : 'Add supplier'}
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 border-b border-line">
        <button
          onClick={() => setTab('items')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition
            ${tab === 'items' ? 'border-teal text-teal' : 'border-transparent text-muted hover:text-ink'}`}
        >
          <Package className="w-4 h-4" /> Items ({items.length})
        </button>
        <button
          onClick={() => setTab('suppliers')}
          className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition
            ${tab === 'suppliers' ? 'border-teal text-teal' : 'border-transparent text-muted hover:text-ink'}`}
        >
          <Truck className="w-4 h-4" /> Suppliers ({suppliers.length})
        </button>
      </div>

      {loading ? (
        <p className="text-muted text-sm">Loading...</p>
      ) : tab === 'items' ? (
        <div className="grid grid-cols-3 gap-4">
          {items.map(item => (
            <div key={item.id} className="bg-white border border-line rounded-xl overflow-hidden">
              <div className="h-32 bg-paper flex items-center justify-center border-b border-line">
                {item.golden_sample_path ? (
                  <img src={getImageUrl(item.golden_sample_path)} alt={item.name} className="w-full h-full object-contain" />
                ) : (
                  <Package className="w-8 h-8 text-muted" strokeWidth={1.5} />
                )}
              </div>
              <div className="p-4">
                <p className="font-medium text-sm text-ink">{item.name}</p>
                <p className="text-xs text-muted font-mono mt-0.5">{item.code}</p>
                <span className="inline-block mt-2 text-xs px-2 py-0.5 rounded-full bg-teal/10 text-teal capitalize">
                  {item.material_group}
                </span>
                <button
                  onClick={() => handleGoldenSampleClick(item.id)}
                  className="w-full mt-3 flex items-center justify-center gap-1.5 text-xs font-medium
                             border border-line rounded-lg py-2 text-muted hover:text-teal hover:border-teal/40 transition"
                >
                  {item.golden_sample_path ? (
                    <><CheckCircle2 className="w-3.5 h-3.5" /> Sample set</>
                  ) : (
                    <><ImagePlus className="w-3.5 h-3.5" /> Set golden sample</>
                  )}
                </button>
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <p className="text-muted text-sm col-span-3 text-center py-12">No items yet — add your first packaging item.</p>
          )}
        </div>
      ) : (
        <div className="bg-white border border-line rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted border-b border-line">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Code</th>
                <th className="px-5 py-3 font-medium">Contact</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map(s => (
                <tr key={s.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-3 text-ink">{s.name}</td>
                  <td className="px-5 py-3 font-mono text-xs text-muted">{s.code}</td>
                  <td className="px-5 py-3 text-muted">{s.contact || '—'}</td>
                </tr>
              ))}
              {suppliers.length === 0 && (
                <tr><td colSpan={3} className="px-5 py-8 text-center text-muted">No suppliers yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showItemModal && (
        <AddItemModal onClose={() => setShowItemModal(false)} onCreated={(item) => setItems([...items, item])} />
      )}
      {showSupplierModal && (
        <AddSupplierModal onClose={() => setShowSupplierModal(false)} onCreated={(s) => setSuppliers([...suppliers, s])} />
      )}
    </div>
  )
}