// frontend/src/components/AuthLayout.jsx
import { ShieldCheck } from 'lucide-react'

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen flex">

      {/* ── Left branded panel ── */}
      <div className="hidden lg:flex lg:w-1/2 bg-ink relative overflow-hidden flex-col justify-between p-12">

        {/* Registration-mark grid pattern, subtle */}
        <div
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(currentColor 1px, transparent 1px), linear-gradient(90deg, currentColor 1px, transparent 1px)",
            backgroundSize: "48px 48px",
            color: "#028090",
          }}
        />

        {/* Scan line sweep */}
        <div className="absolute inset-x-0 top-0 h-1 scan-line"
             style={{ background: "linear-gradient(90deg, transparent, #028090, transparent)" }} />

        <div className="relative z-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal/20 border border-teal/40 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-teal" strokeWidth={2} />
          </div>
          <span className="font-display font-semibold text-white tracking-tight">
            Inspecta<span className="text-teal">AI</span>
          </span>
        </div>

        <div className="relative z-10">
          <h1 className="font-display text-4xl font-bold text-white leading-tight mb-4">
            Every batch,<br />verified.
          </h1>
          <p className="text-white/60 font-body text-sm leading-relaxed max-w-sm">
            Five AI models inspect physical defects, colour deviation, anomalies,
            barcodes, and supplier risk — before packaging ever reaches your line.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-6 text-white/40 text-xs font-mono">
          <span className="reg-mark">YOLOv8</span>
          <span className="reg-mark">EfficientNet</span>
          <span className="reg-mark">Grad-CAM</span>
        </div>
      </div>

      {/* ── Right form panel ── */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-paper">
        <div className="w-full max-w-sm">
          {children}
        </div>
      </div>
    </div>
  )
}