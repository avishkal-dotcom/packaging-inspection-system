// frontend/src/pages/dashboard/PredictionsPage.jsx
import { useState, useRef, useEffect } from 'react'
import {
  UploadCloud, Loader2, CheckCircle2, XCircle,
  ScanLine, Palette, Sparkles, Barcode, RotateCcw
} from 'lucide-react'
import api from '../../api/client.js'
import { getItems, getSuppliers } from '../../api/catalog.js'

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

export default function PredictionsPage() {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [itemId, setItemId] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const [expectedBarcode, setExpectedBarcode] = useState('')
  const [items, setItems] = useState([])
  const [suppliers, setSuppliers] = useState([])
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    getItems().then(setItems).catch(() => {})
    getSuppliers().then(setSuppliers).catch(() => {})
  }, [])

  const handleFileSelect = (e) => {
    const selected = e.target.files[0]
    if (!selected) return
    setFile(selected)
    setPreviewUrl(URL.createObjectURL(selected))
    setResult(null)
    setError(null)
  }

  const handleAnalyze = async () => {
    if (!file) return
    setLoading(true)
    setError(null)

    const formData = new FormData()
    formData.append('image', file)
    if (itemId) formData.append('item_id', itemId)
    if (supplierId) formData.append('supplier_id', supplierId)
    if (expectedBarcode) formData.append('expected_barcode', expectedBarcode)

    try {
      const res = await api.post('/analyze/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setResult(res.data)
    } catch (err) {
      setError('Analysis failed — check that the backend server is running.')
    } finally {
      setLoading(false)
    }
  }

  const handleReset = () => {
    setFile(null)
    setPreviewUrl(null)
    setResult(null)
    setError(null)
    setExpectedBarcode('')
    setItemId('')
    setSupplierId('')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Predictions</h1>
      <p className="text-muted text-sm mb-8">Upload a packaging image to run the full inspection pipeline</p>

      <div className="grid grid-cols-2 gap-6">

        {/* ── Left: Upload panel ── */}
        <div>
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-line rounded-xl h-64 flex flex-col items-center
                       justify-center cursor-pointer hover:border-teal/50 hover:bg-teal/5 transition
                       overflow-hidden relative"
          >
            {previewUrl ? (
              <img src={previewUrl} alt="Preview" className="w-full h-full object-contain" />
            ) : (
              <>
                <UploadCloud className="w-8 h-8 text-muted mb-3" strokeWidth={1.5} />
                <p className="text-sm font-medium text-ink">Click to upload packaging image</p>
                <p className="text-xs text-muted mt-1">JPG, PNG, or WebP</p>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 mt-4">
            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Item <span className="text-muted font-normal">(optional)</span>
              </label>
              <select
                value={itemId}
                onChange={(e) => setItemId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm
                           focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
              >
                <option value="">— None —</option>
                {items.map(i => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-ink mb-1.5">
                Supplier <span className="text-muted font-normal">(optional)</span>
              </label>
              <select
                value={supplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm
                           focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
              >
                <option value="">— None —</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-3">
            <label className="block text-sm font-medium text-ink mb-1.5">
              Expected barcode <span className="text-muted font-normal">(optional — from Purchase Order)</span>
            </label>
            <input
              type="text"
              value={expectedBarcode}
              onChange={(e) => setExpectedBarcode(e.target.value)}
              placeholder="e.g. 8901030826501"
              className="w-full px-3 py-2.5 rounded-lg border border-line bg-white text-sm font-mono
                         focus:outline-none focus:ring-2 focus:ring-teal/40 focus:border-teal transition"
            />
          </div>

          <div className="flex gap-3 mt-4">
            <button
              onClick={handleAnalyze}
              disabled={!file || loading}
              className="flex-1 flex items-center justify-center gap-2 bg-ink text-white rounded-lg py-2.5
                         text-sm font-medium hover:bg-teal transition disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running inspection...
                </>
              ) : (
                <>
                  <ScanLine className="w-4 h-4" />
                  Run inspection
                </>
              )}
            </button>

            {(file || result) && (
              <button
                onClick={handleReset}
                className="px-4 py-2.5 rounded-lg border border-line text-muted hover:text-ink hover:bg-paper transition"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>

          {error && (
            <p className="text-critical text-sm bg-critical/10 border border-critical/20 rounded-lg px-3 py-2 mt-4">
              {error}
            </p>
          )}
        </div>

        {/* ── Right: Results panel ── */}
        <div>
          {!result ? (
            <div className="h-full flex items-center justify-center border border-line rounded-xl bg-white">
              <p className="text-sm text-muted">Results will appear here after inspection</p>
            </div>
          ) : (
            <div className="space-y-4">

              <div className={`rounded-xl p-5 flex items-center gap-4 border
                ${result.overall_result === 'PASS'
                  ? 'bg-success/10 border-success/20'
                  : 'bg-critical/10 border-critical/20'}`}>
                {result.overall_result === 'PASS' ? (
                  <CheckCircle2 className="w-8 h-8 text-success shrink-0" strokeWidth={1.5} />
                ) : (
                  <XCircle className="w-8 h-8 text-critical shrink-0" strokeWidth={1.5} />
                )}
                <div>
                  <p className={`font-display font-bold text-lg
                    ${result.overall_result === 'PASS' ? 'text-success' : 'text-critical'}`}>
                    {result.overall_result === 'PASS' ? 'Passed inspection' : 'Failed inspection'}
                  </p>
                  {result.fail_reasons?.length > 0 && (
                    <p className="text-sm text-critical/80 mt-0.5">
                      {result.fail_reasons.join(' · ')}
                    </p>
                  )}
                  <p className="text-xs text-muted font-mono mt-1">Inspection #{result.inspection_id}</p>
                </div>
              </div>

              <ModelResultCard icon={ScanLine} title="Physical Defects (YOLOv8)" mode={result.yolo_result?.mode}>
                <p className="text-sm text-ink">
                  {result.yolo_result?.defect_count || 0} defect(s) detected
                </p>
                {result.yolo_result?.defects?.map((d, i) => (
                  <p key={i} className="text-xs text-muted font-mono mt-1">
                    {d.class_name} — {(d.confidence * 100).toFixed(0)}% confidence
                  </p>
                ))}
              </ModelResultCard>

              <ModelResultCard icon={Palette} title="Colour & Print (EfficientNet)" mode={result.efficientnet_result?.mode}>
                <p className="text-sm text-ink">
                  Print quality: <span className="font-medium">{result.efficientnet_result?.print_quality}</span>
                </p>
              </ModelResultCard>

              <ModelResultCard icon={Sparkles} title="Anomaly Score (Autoencoder)" mode={result.autoencoder_result?.mode}>
                <p className="text-sm text-ink">
                  Score: <span className="font-mono">{result.autoencoder_result?.anomaly_score}</span>
                  {result.autoencoder_result?.is_anomaly && (
                    <span className="text-warning ml-2">⚠ anomalous</span>
                  )}
                </p>
              </ModelResultCard>

              <ModelResultCard icon={Barcode} title="Barcode & Text (pyzbar / Tesseract)" mode={result.ocr_result?.mode}>
                <p className="text-sm text-ink font-mono">
                  {result.ocr_result?.barcode_value || 'No barcode detected'}
                </p>
                {result.ocr_result?.barcode_match === false && (
                  <p className="text-xs text-critical mt-1">⚠ Does not match expected barcode</p>
                )}
              </ModelResultCard>

            </div>
          )}
        </div>
      </div>
    </div>
  )
}