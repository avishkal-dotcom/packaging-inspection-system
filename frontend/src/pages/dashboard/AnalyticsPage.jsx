// frontend/src/pages/dashboard/AnalyticsPage.jsx
import { useEffect, useState } from 'react'
import {
  BarChart, Bar, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import { BarChart3, TrendingUp, Cpu, ShieldAlert } from 'lucide-react'
import {
  getDefectsByType, getInspectionsOverTime, getModelModeSummary, getSupplierRisk
} from '../../api/analytics.js'

const COLORS = {
  pass: '#2F9E44',
  fail: '#C0392B',
  teal: '#028090',
  real: '#028090',
  mock: '#C98A1E',
}

const RISK_BADGE = {
  high:    'bg-critical/10 text-critical',
  medium:  'bg-warning/10 text-warning',
  low:     'bg-success/10 text-success',
  unknown: 'bg-ink/10 text-muted',
}

function Section({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="bg-white border border-line rounded-xl p-6">
      <div className="flex items-center gap-2 mb-1">
        <Icon className="w-4 h-4 text-teal" strokeWidth={2} />
        <h2 className="font-display font-semibold text-ink text-sm">{title}</h2>
      </div>
      <p className="text-xs text-muted mb-4">{subtitle}</p>
      {children}
    </div>
  )
}

export default function AnalyticsPage() {
  const [defects, setDefects] = useState([])
  const [trend, setTrend] = useState([])
  const [modelSummary, setModelSummary] = useState(null)
  const [supplierRisk, setSupplierRisk] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      getDefectsByType(),
      getInspectionsOverTime(),
      getModelModeSummary(),
      getSupplierRisk(),
    ]).then(([d, t, m, r]) => {
      setDefects(d)
      setTrend(t)
      setModelSummary(m)
      setSupplierRisk(r)
    }).finally(() => setLoading(false))
  }, [])

  const modelChartData = modelSummary
    ? Object.entries(modelSummary).map(([model, counts]) => ({
        model: model === 'efficientnet' ? 'EfficientNet'
             : model === 'autoencoder'  ? 'Autoencoder'
             : model === 'yolo'         ? 'YOLOv8'
             : 'OCR',
        real: counts.real,
        mock: counts.mock,
      }))
    : []

  if (loading) {
    return <p className="text-muted text-sm">Loading analytics...</p>
  }

  return (
    <div>
      <h1 className="font-display text-2xl font-bold text-ink mb-1">Analytics</h1>
      <p className="text-muted text-sm mb-8">Trends and patterns across all inspections</p>

      <div className="grid grid-cols-2 gap-6 mb-6">

        {/* Pass/Fail over time */}
        <Section icon={TrendingUp} title="Inspections Over Time" subtitle="Daily pass/fail counts">
          {trend.length === 0 ? (
            <p className="text-sm text-muted py-12 text-center">No data yet — run some inspections first.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <LineChart data={trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE6E4" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="pass" stroke={COLORS.pass} strokeWidth={2} name="Passed" />
                <Line type="monotone" dataKey="fail" stroke={COLORS.fail} strokeWidth={2} name="Failed" />
              </LineChart>
            </ResponsiveContainer>
          )}
        </Section>

        {/* Defects by type */}
        <Section icon={BarChart3} title="Defects by Type" subtitle="Frequency across all YOLOv8 detections">
          {defects.length === 0 ? (
            <p className="text-sm text-muted py-12 text-center">No defects recorded yet.</p>
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={defects}>
                <CartesianGrid strokeDasharray="3 3" stroke="#DCE6E4" />
                <XAxis dataKey="defect_type" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill={COLORS.teal} radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Section>
      </div>

      {/* Supplier Risk Scores — LSTM + statistical baseline */}
      <div className="mb-6">
        <Section
          icon={ShieldAlert}
          title="Supplier Risk Scores"
          subtitle="LSTM prediction where enough history exists; statistical baseline otherwise"
        >
          {supplierRisk.length === 0 ? (
            <p className="text-sm text-muted py-8 text-center">No suppliers added yet.</p>
          ) : (
            <div className="space-y-2">
              {supplierRisk.map(s => (
                <div key={s.supplier_id} className="flex items-center gap-4 p-3 rounded-lg border border-line">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink truncate">{s.supplier_name}</p>
                    <p className="text-xs text-muted">
                      {s.failed_inspections}/{s.total_inspections} inspections failed
                      <span className="ml-1.5 font-mono opacity-60">
                        · {s.model_mode === 'real' ? 'LSTM' : s.model_mode === 'statistical_fallback' ? 'baseline' : 'no data'}
                      </span>
                    </p>
                  </div>
                  <div className="w-32 h-2 bg-paper rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${s.risk_score}%`,
                        background: s.risk_level === 'high' ? COLORS.fail
                                  : s.risk_level === 'medium' ? '#C98A1E'
                                  : COLORS.pass,
                      }}
                    />
                  </div>
                  <span className={`text-xs font-mono font-semibold px-2.5 py-1 rounded-full shrink-0 ${RISK_BADGE[s.risk_level]}`}>
                    {s.risk_score.toFixed(0)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Section>
      </div>

      {/* Model maturity chart */}
      <Section icon={Cpu} title="Model Pipeline Maturity" subtitle="How many inspections used real vs mock inference, per model">
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={modelChartData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#DCE6E4" />
            <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
            <YAxis type="category" dataKey="model" tick={{ fontSize: 11 }} width={90} />
            <Tooltip />
            <Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar dataKey="real" stackId="a" fill={COLORS.real} name="Real inference" radius={[0, 0, 0, 0]} />
            <Bar dataKey="mock" stackId="a" fill={COLORS.mock} name="Mock mode" radius={[0, 4, 4, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Section>
    </div>
  )
}