// frontend/src/pages/dashboard/ActionQueuePage.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AlertOctagon, Clock, ArrowRight, Loader2 } from 'lucide-react'
import api from '../../api/client.js'
import { getItems, getSuppliers } from '../../api/catalog.js'
import { getImageUrl } from '../../utils/imageUrl.js'

export default function ActionQueuePage() {
  const navigate = useNavigate()
  const [pending, setPending] = useState([])
  const [items, setItems] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      api.get('/inspections/pending/queue'),
      getItems(),
      getSuppliers(),
    ]).then(([pendingRes, itemsData, suppliersData]) => {
      setPending(pendingRes.data)
      setItems(itemsData)
      setSuppliers(suppliersData)
    }).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading queue...
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-1">
        <h1 className="font-display text-2xl font-bold text-ink">Action Queue</h1>
        {pending.length > 0 && (
          <span className="bg-critical text-white text-xs font-semibold px-2 py-0.5 rounded-full">
            {pending.length}
          </span>
        )}
      </div>
      <p className="text-muted text-sm mb-8">
        Failed inspections awaiting a QC manager disposition decision
      </p>

      {pending.length === 0 ? (
        <div className="bg-white border border-line rounded-xl p-12 text-center">
          <AlertOctagon className="w-8 h-8 text-success mx-auto mb-3" strokeWidth={1.5} />
          <p className="text-sm text-ink font-medium">Queue is empty</p>
          <p className="text-sm text-muted mt-1">No pending dispositions — everything is up to date.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map(insp => {
            const itemName = items.find(i => i.id === insp.item_id)?.name
            const supplierName = suppliers.find(s => s.id === insp.supplier_id)?.name

            return (
              <button
                key={insp.id}
                onClick={() => navigate(`/dashboard/inspections/${insp.id}`)}
                className="w-full flex items-center gap-4 bg-white border border-line rounded-xl p-4
                           hover:border-teal/40 hover:bg-teal/5 transition text-left"
              >
                <img
                  src={getImageUrl(insp.image_path)}
                  alt=""
                  className="w-16 h-16 rounded-lg object-cover bg-paper shrink-0"
                />

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-critical bg-critical/10 px-2 py-0.5 rounded-full">
                      {insp.ncr_number}
                    </span>
                    <span className="text-xs text-muted">#{insp.id}</span>
                  </div>
                  <p className="text-sm text-ink font-medium mt-1 truncate">
                    {itemName || 'Unassigned item'}
                    {supplierName && <span className="text-muted font-normal"> · {supplierName}</span>}
                  </p>
                  <p className="text-xs text-critical/80 mt-0.5 truncate">
                    {insp.fail_reasons?.join(' · ')}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-1 text-xs text-muted">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(insp.inspected_at).toLocaleDateString()}
                  </div>
                  <ArrowRight className="w-4 h-4 text-muted" />
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}