// frontend/src/pages/dashboard/OverviewPage.jsx
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, XCircle, ScanLine, TrendingUp, ImageOff } from 'lucide-react'
import api from '../../api/client.js'

function KpiCard({ icon: Icon, label, value, tone = 'default' }) {
  const toneClasses = {
    default:  'text-ink bg-ink/5 border-ink/10',
    success:  'text-success bg-success/10 border-success/20',
    critical: 'text-critical bg-critical/10 border-critical/20',
    teal:     'text-teal bg-teal/10 border-teal/20',
  }
  return (
    <div className="bg-white border border-line rounded-xl p-5">
      <div className={`w-9 h-9 rounded-lg border flex items-center justify-center mb-4 ${toneClasses[tone]}`}>
        <Icon className="w-4 h-4" strokeWidth={2} />
      </div>
      <p className="font-mono text-2xl font-semibold text-ink">{value}</p>
      <p className="text-sm text-muted mt-1">{label}</p>
    </div>
  )
}

function StatusBadge({ result }) {
  const isPass = result === 'PASS'
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium
      ${isPass ? 'bg-success/10 text-success' : 'bg-critical/10 text-critical'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${isPass ? 'bg-success' : 'bg-critical'}`} />
      {result}
    </span>
  )
}

export default function OverviewPage() {
  const navigate = useNavigate()   // ← must be here, inside the component function

  const [inspections, setInspections] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    api.get('/inspections/')
      .then(res => setInspections(res.data))
      .catch(err => setError('Could not reach the backend. Is uvicorn running?'))
      .finally(() => setLoading(false))
  }, [])

  const total  = inspections.length
  const passed = inspections.filter(i => i.overall_result === 'PASS').length
  const failed = inspections.filter(i => i.overall_result === 'FAIL').length
  const passRate = total > 0 ? Math.round((passed / total) * 100) : 0

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Overview</h1>
      <p className="text-muted text-sm mb-8">Live inspection activity from your backend</p>

      {error && (
        <div className="bg-critical/10 border border-critical/20 text-critical text-sm rounded-lg px-4 py-3 mb-6">
          {error}
        </div>
      )}

      {/* ── KPI cards ── */}
      <div className="grid grid-cols-4 gap-4 mb-8">
        <KpiCard icon={ScanLine}    label="Total inspections" value={total}      tone="teal" />
        <KpiCard icon={CheckCircle2} label="Passed"            value={passed}     tone="success" />
        <KpiCard icon={XCircle}     label="Failed"            value={failed}     tone="critical" />
        <KpiCard icon={TrendingUp}  label="Pass rate"         value={`${passRate}%`} tone="default" />
      </div>

      {/* ── Recent inspections table ── */}
      <div className="bg-white border border-line rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-line">
          <h2 className="font-display font-semibold text-ink text-sm">Recent Inspections</h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-muted text-sm">Loading...</div>
        ) : inspections.length === 0 ? (
          <div className="p-12 text-center">
            <ImageOff className="w-8 h-8 text-muted mx-auto mb-3" strokeWidth={1.5} />
            <p className="text-sm text-ink font-medium">No inspections yet</p>
            <p className="text-sm text-muted mt-1">Run your first analysis from the Predictions tab.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-muted border-b border-line">
                <th className="px-5 py-3 font-medium">ID</th>
                <th className="px-5 py-3 font-medium">Result</th>
                <th className="px-5 py-3 font-medium">Fail Reasons</th>
                <th className="px-5 py-3 font-medium">Inspected At</th>
              </tr>
            </thead>
            <tbody>
              {inspections.slice(0, 8).map(insp => (
                <tr
                  key={insp.id}
                  onClick={() => navigate(`/dashboard/inspections/${insp.id}`)}
                  className="border-b border-line last:border-0 hover:bg-paper transition cursor-pointer"
                >
                  <td className="px-5 py-3 font-mono text-ink">#{insp.id}</td>
                  <td className="px-5 py-3"><StatusBadge result={insp.overall_result} /></td>
                  <td className="px-5 py-3 text-muted">
                    {insp.fail_reasons?.length ? insp.fail_reasons.join(', ') : '—'}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-muted">
                    {new Date(insp.inspected_at).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}