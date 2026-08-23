// frontend/src/pages/dashboard/SettingsPage.jsx
import { useEffect, useState } from 'react'
import { Sliders, Bell, Database, Save, Loader2 } from 'lucide-react'
import { getSettings, updateSettings } from '../../api/settings.js'

function SettingRow({ label, description, children }) {
  return (
    <div className="flex items-center justify-between py-4 border-b border-line last:border-0">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="text-xs text-muted mt-0.5">{description}</p>
      </div>
      {children}
    </div>
  )
}

function Toggle({ checked, onChange }) {
  return (
    <button
      onClick={onChange}
      className={`w-10 h-6 rounded-full transition relative shrink-0
        ${checked ? 'bg-teal' : 'bg-line'}`}
    >
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-all
        ${checked ? 'left-4.5' : 'left-0.5'}`} />
    </button>
  )
}

export default function SettingsPage() {
  const [form, setForm] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    getSettings()
      .then(setForm)
      .finally(() => setLoading(false))
  }, [])

  const handleThresholdChange = (key, value) => {
    setForm({ ...form, [key]: parseFloat(value) })
    setSaved(false)
  }

  const toggleNotification = (key) => {
    setForm({ ...form, [key]: !form[key] })
    setSaved(false)
  }

  const handleRetentionChange = (e) => {
    setForm({ ...form, image_retention_days: e.target.value })
    setSaved(false)
  }

  const handleSaveAll = async () => {
    setSaving(true)
    try {
      const updated = await updateSettings(form)
      setForm(updated)
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch {
      alert('Could not save settings — check the backend server.')
    } finally {
      setSaving(false)
    }
  }

  if (loading || !form) {
    return (
      <div className="flex items-center gap-2 text-muted text-sm">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading settings...
      </div>
    )
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink mb-1">Settings</h1>
        <p className="text-muted text-sm">Configure inspection thresholds and notification preferences</p>
      </div>

      {/* ── Detection thresholds ── */}
      <div className="bg-white border border-line rounded-xl p-6">
        <div className="flex items-center gap-2 mb-1">
          <Sliders className="w-4 h-4 text-teal" strokeWidth={2} />
          <h2 className="font-display font-semibold text-ink text-sm">Detection Thresholds</h2>
        </div>
        <p className="text-xs text-muted mb-4">
          Adjust per-model sensitivity. Lower values increase recall; higher values reduce false alarms.
        </p>

        <div className="space-y-5">
          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-sm text-ink">YOLOv8 confidence minimum</label>
              <span className="font-mono text-sm text-teal">{form.yolo_confidence.toFixed(2)}</span>
            </div>
            <input
              type="range" min="0.1" max="0.9" step="0.05"
              value={form.yolo_confidence}
              onChange={(e) => handleThresholdChange('yolo_confidence', e.target.value)}
              className="w-full accent-teal"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-sm text-ink">Colour deviation tolerance (Delta-E)</label>
              <span className="font-mono text-sm text-teal">{form.colour_delta_e.toFixed(1)}</span>
            </div>
            <input
              type="range" min="1" max="10" step="0.5"
              value={form.colour_delta_e}
              onChange={(e) => handleThresholdChange('colour_delta_e', e.target.value)}
              className="w-full accent-teal"
            />
          </div>

          <div>
            <div className="flex justify-between mb-1.5">
              <label className="text-sm text-ink">Anomaly score threshold</label>
              <span className="font-mono text-sm text-teal">{form.anomaly_threshold.toFixed(2)}</span>
            </div>
            <input
              type="range" min="0.1" max="0.9" step="0.05"
              value={form.anomaly_threshold}
              onChange={(e) => handleThresholdChange('anomaly_threshold', e.target.value)}
              className="w-full accent-teal"
            />
          </div>
        </div>
      </div>

      {/* ── Notifications ── */}
      <div className="bg-white border border-line rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Bell className="w-4 h-4 text-teal" strokeWidth={2} />
          <h2 className="font-display font-semibold text-ink text-sm">Notifications</h2>
        </div>

        <SettingRow label="Critical defect alerts" description="Notify immediately when a Critical severity defect is found">
          <Toggle checked={form.notify_critical_defects} onChange={() => toggleNotification('notify_critical_defects')} />
        </SettingRow>
        <SettingRow label="Daily summary" description="Email a summary of the day's inspections">
          <Toggle checked={form.notify_daily_summary} onChange={() => toggleNotification('notify_daily_summary')} />
        </SettingRow>
        <SettingRow label="Supplier risk changes" description="Alert when a supplier's risk score crosses 75">
          <Toggle checked={form.notify_supplier_risk} onChange={() => toggleNotification('notify_supplier_risk')} />
        </SettingRow>
      </div>

      {/* ── Data retention ── */}
      <div className="bg-white border border-line rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Database className="w-4 h-4 text-teal" strokeWidth={2} />
          <h2 className="font-display font-semibold text-ink text-sm">Data</h2>
        </div>
        <SettingRow label="Inspection image retention" description="How long uploaded images are stored on the local server">
          <select
            value={form.image_retention_days}
            onChange={handleRetentionChange}
            className="text-sm border border-line rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-teal/40"
          >
            <option value="30">30 days</option>
            <option value="90">90 days</option>
            <option value="365">1 year</option>
            <option value="indefinite">Indefinite</option>
          </select>
        </SettingRow>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={handleSaveAll}
          disabled={saving}
          className="flex items-center gap-2 bg-ink text-white rounded-lg px-4 py-2.5
                     text-sm font-medium hover:bg-teal transition disabled:opacity-60"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save all settings'}
        </button>
        {saved && <span className="text-sm text-success font-medium">Saved to database ✓</span>}
      </div>
    </div>
  )
}