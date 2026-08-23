// frontend/src/pages/dashboard/InspectionDetailPage.jsx
import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft, CheckCircle2, XCircle, ScanLine,
  Palette, Sparkles, Barcode, Loader2,
  Download, AlertTriangle, RotateCcw, ShieldAlert
} from 'lucide-react'
import api from '../../api/client.js'
import { getImageUrl } from '../../utils/imageUrl.js'
import { getItems, getSuppliers } from '../../api/catalog.js'
import { updateDisposition, getNcrPdfUrl } from '../../api/disposition.js'
import { getSession } from '../../api/auth.js'

function ModelResultCard({ icon: Icon, title, mode, children }) {
  return (
    <div className="bg-white border border-line rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon className="w-4 h-4 text-teal" strokeWidth={2} />
          <h3 className="font-medium text-sm text-ink">{title}</h3>
        </div>
        <span className={`text-xs font-mono px-2 py-0.5 rounded-full
          ${mode === 'real' ? 'bg-teal/10 text-teal' : 'bg-warning/10 text-warning'}`}>
          {mode === 'real' ? 'live model' : 'mock'}
        </span>
      </div>
      {children}
    </div>
  )
}

function HeatmapPreview({ path, label }) {
  if (!path) return null
  return (
    <div className="mt-3 pt-3 border-t border-line">
      <p className="text-xs text-muted mb-1.5">{label}</p>
      <img
        src={getImageUrl(path)}
        alt={label}
        className="w-full max-h-40 object-contain rounded-lg border border-line bg-paper"
      />
    </div>
  )
}

const DISPOSITION_OPTIONS = [
  { value: 'accepted',                label: 'Accept',              icon: CheckCircle2, tone: 'success' },
  { value: 'accepted_with_deviation', label: 'Accept w/ deviation', icon: AlertTriangle, tone: 'warning' },
  { value: 'rejected',                label: 'Reject',              icon: XCircle,       tone: 'critical' },
  { value: 'reinspect',               label: 'Re-inspect',          icon: RotateCcw,     tone: 'default' },
]

const TONE_CLASSES = {
  success:  'bg-success/10 text-success border-success/30 hover:bg-success/20',
  warning:  'bg-warning/10 text-warning border-warning/30 hover:bg-warning/20',
  critical: 'bg-critical/10 text-critical border-critical/30 hover:bg-critical/20',
  default:  'bg-ink/5 text-ink border-ink/20 hover:bg-ink/10',
}

const DISPOSITION_BADGE = {
  pending:                  { label: 'Pending review',            cls: 'bg-warning/10 text-warning' },
  accepted:                 { label: 'Accepted',                  cls: 'bg-success/10 text-success' },
  accepted_with_deviation:  { label: 'Accepted w/ deviation',     cls: 'bg-warning/10 text-warning' },
  rejected:                 { label: 'Rejected',                  cls: 'bg-critical/10 text-critical' },
  reinspect:                { label: 'Re-inspection required',    cls: 'bg-ink/10 text-ink' },
}

export default function InspectionDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const session = getSession()

  const [inspection, setInspection] = useState(null)
  const [items, setItems] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get(`/inspections/${id}`)
      .then(res => setInspection(res.data))
      .catch(() => setError('Could not load this inspection.'))
      .finally(() => setLoading(false))

    getItems().then(setItems).catch(() => {})
    getSuppliers().then(setSuppliers).catch(() => {})
  }, [id])

  const handleDisposition = async (dispositionValue) => {
    setSaving(true)
    try {
      const updated = await updateDisposition(id, {
        disposition: dispositionValue,
        dispositionBy: session?.user?.full_name || 'Unknown user',
        notes: notes || null,
      })
      setInspection(updated)
      setNotes('')
    } catch {
      alert('Could not update disposition — check the backend server.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-muted text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading inspection...
      </div>
    )
  }

  if (error || !inspection) {
    return (
      <div>
        <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-muted hover:text-ink mb-4">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <p className="text-critical text-sm">{error || 'Inspection not found.'}</p>
      </div>
    )
  }

  const itemName = items.find(i => i.id === inspection.item_id)?.name
  const supplierName = suppliers.find(s => s.id === inspection.supplier_id)?.name
  const badge = DISPOSITION_BADGE[inspection.disposition] || DISPOSITION_BADGE.pending
  const needsDecision = inspection.overall_result === 'FAIL' && inspection.disposition === 'pending'

  return (
    <div>
      <button onClick={() => navigate(-1)} className="flex items-center gap-1.5 text-sm text-muted hover:text-ink mb-6">
        <ArrowLeft className="w-4 h-4" /> Back to overview
      </button>

      <div className="grid grid-cols-2 gap-6">

        {/* ── Left column: image + verdict + disposition ── */}
        <div>

          <div className="border border-line rounded-xl overflow-hidden bg-white mb-4">
            <img
              src={getImageUrl(inspection.image_path)}
              alt={`Inspection ${inspection.id}`}
              className="w-full h-72 object-contain bg-paper"
            />
          </div>

          <div
            className={
              'rounded-xl p-5 flex items-center gap-4 border mb-4 ' +
              (inspection.overall_result === 'PASS'
                ? 'bg-success/10 border-success/20'
                : 'bg-critical/10 border-critical/20')
            }
          >
            {inspection.overall_result === 'PASS' ? (
              <CheckCircle2 className="w-8 h-8 text-success shrink-0" strokeWidth={1.5} />
            ) : (
              <XCircle className="w-8 h-8 text-critical shrink-0" strokeWidth={1.5} />
            )}
            <div>
              <p className={
                'font-display font-bold text-lg ' +
                (inspection.overall_result === 'PASS' ? 'text-success' : 'text-critical')
              }>
                Inspection #{inspection.id} — {inspection.overall_result}
              </p>

              {inspection.fail_reasons && inspection.fail_reasons.length > 0 && (
                <p className="text-sm text-critical/80 mt-0.5">
                  {inspection.fail_reasons.join(' · ')}
                </p>
              )}

              {(itemName || supplierName) && (
                <p className="text-xs text-muted mt-1">
                  {itemName || ''}{itemName && supplierName && ' · '}{supplierName || ''}
                </p>
              )}

              <p className="text-xs text-muted font-mono mt-1">
                {new Date(inspection.inspected_at).toLocaleString()}
              </p>
            </div>
          </div>

          {inspection.overall_result === 'FAIL' && (
            <div className="bg-white border border-line rounded-xl p-5">

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-teal" strokeWidth={2} />
                  <h3 className="font-medium text-sm text-ink">Non-Conformance Report</h3>
                </div>
                <span className={'text-xs font-medium px-2.5 py-1 rounded-full ' + badge.cls}>
                  {badge.label}
                </span>
              </div>

              <div className="flex items-center justify-between mb-4 pb-4 border-b border-line">
                <div>
                  <p className="text-xs text-muted">NCR Number</p>
                  <p className="font-mono text-sm text-ink">{inspection.ncr_number}</p>
                </div>
                
                <a
                  href={getNcrPdfUrl(inspection.id)}
                  className="flex items-center gap-1.5 text-xs font-medium text-teal border border-teal/30 rounded-lg px-3 py-1.5 hover:bg-teal/10 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PDF
                </a>
              </div>

              {inspection.disposition !== 'pending' && (
                <div className="text-sm text-ink bg-paper rounded-lg p-3 mb-4">
                  <p><span className="font-medium">Decided by:</span> {inspection.disposition_by}</p>
                  {inspection.disposition_notes && (
                    <p className="mt-1 text-muted">"{inspection.disposition_notes}"</p>
                  )}
                  <p className="text-xs text-muted mt-1 font-mono">
                    {inspection.disposition_at && new Date(inspection.disposition_at).toLocaleString()}
                  </p>
                </div>
              )}

              {needsDecision && (
                <div>
                  <p className="text-xs text-muted mb-2">Select a disposition to close this NCR:</p>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {DISPOSITION_OPTIONS.map((opt) => {
                      const OptIcon = opt.icon
                      return (
                        <button
                          key={opt.value}
                          disabled={saving}
                          onClick={() => handleDisposition(opt.value)}
                          className={
                            'flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium border transition disabled:opacity-50 ' +
                            TONE_CLASSES[opt.tone]
                          }
                        >
                          <OptIcon className="w-4 h-4" />
                          {opt.label}
                        </button>
                      )
                    })}
                  </div>
                  <textarea
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional notes for this decision..."
                    rows={2}
                    className="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
                  />
                </div>
              )}

            </div>
          )}

        </div>

        {/* ── Right column: model breakdown ── */}
        <div className="space-y-4">

          <ModelResultCard icon={ScanLine} title="Physical Defects (YOLOv8)" mode={inspection.yolo_result?.mode}>
            <p className="text-sm text-ink">
              {inspection.yolo_result?.defect_count || 0} defect(s) detected
            </p>
            {inspection.yolo_result?.defects?.map((d, i) => (
              <p key={i} className="text-xs text-muted font-mono mt-1">
                {d.class_name} — {(d.confidence * 100).toFixed(0)}% confidence
              </p>
            ))}
          </ModelResultCard>

          <ModelResultCard icon={Palette} title="Colour & Print (EfficientNet)" mode={inspection.efficientnet_result?.mode}>
            <p className="text-sm text-ink">
              Print quality: <span className="font-medium">{inspection.efficientnet_result?.print_quality}</span>
            </p>
            <HeatmapPreview
              path={inspection.efficientnet_heatmap_path}
              label="Grad-CAM explainability heatmap"
            />
          </ModelResultCard>

          <ModelResultCard icon={Sparkles} title="Anomaly Score (Autoencoder)" mode={inspection.autoencoder_result?.mode}>
            <p className="text-sm text-ink">
              Score: <span className="font-mono">{inspection.autoencoder_result?.anomaly_score}</span>
              {inspection.autoencoder_result?.is_anomaly && (
                <span className="text-warning ml-2">⚠ anomalous</span>
              )}
            </p>
            <HeatmapPreview
              path={inspection.autoencoder_heatmap_path}
              label="Reconstruction-error heatmap"
            />
          </ModelResultCard>

          <ModelResultCard icon={Barcode} title="Barcode & Text (pyzbar / CRNN)" mode={inspection.ocr_result?.mode}>
            <p className="text-sm text-ink font-mono">
              {inspection.ocr_result?.barcode_value || 'No barcode detected'}
            </p>
            {inspection.ocr_result?.text_extracted && (
              <>
                <p className="text-xs text-muted mt-2 line-clamp-3">
                  {inspection.ocr_result.text_extracted}
                </p>
                <span className={`inline-block mt-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded
                  ${inspection.ocr_result?.text_extraction_method === 'crnn'
                    ? 'bg-teal/10 text-teal'
                    : 'bg-warning/10 text-warning'}`}>
                  {inspection.ocr_result?.text_extraction_method === 'crnn' ? 'read via CRNN' : 'Tesseract fallback'}
                </span>
              </>
            )}
          </ModelResultCard>

        </div>

      </div>
    </div>
  )
}