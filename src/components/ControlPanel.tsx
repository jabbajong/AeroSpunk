import type { ReactNode } from 'react'
import { useSceneStore, type VizMode } from '../store/sceneStore'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="border-b border-white/10 px-4 py-3.5 last:border-b-0">
      <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
      {children}
    </div>
  )
}

function Row({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  return (
    <div className="mb-2.5 last:mb-0">
      <div className="mb-1 flex items-center justify-between text-xs text-slate-300">
        <span>{label}</span>
        {value && <span className="font-mono text-sky-300">{value}</span>}
      </div>
      {children}
    </div>
  )
}

const VIZ_MODES: { id: VizMode; label: string }[] = [
  { id: 'particles', label: 'Particles' },
  { id: 'streamlines', label: 'Streamlines' },
  { id: 'both', label: 'Both' },
]

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-200 transition hover:bg-white/10"
    >
      <span>{label}</span>
      <span
        className={`relative h-5 w-9 rounded-full transition ${checked ? 'bg-sky-500' : 'bg-slate-700'}`}
      >
        <span
          className="absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all"
          style={{ left: checked ? '1.125rem' : '0.125rem' }}
        />
      </span>
    </button>
  )
}

export function ControlPanel() {
  const panelOpen = useSceneStore((s) => s.panelOpen)
  const windSpeed = useSceneStore((s) => s.windSpeed)
  const setWindSpeed = useSceneStore((s) => s.setWindSpeed)
  const vizMode = useSceneStore((s) => s.vizMode)
  const setVizMode = useSceneStore((s) => s.setVizMode)
  const particleDensity = useSceneStore((s) => s.particleDensity)
  const setParticleDensity = useSceneStore((s) => s.setParticleDensity)
  const showPressure = useSceneStore((s) => s.showPressure)
  const setShowPressure = useSceneStore((s) => s.setShowPressure)
  const showTunnel = useSceneStore((s) => s.showTunnel)
  const setShowTunnel = useSceneStore((s) => s.setShowTunnel)
  const autoRotate = useSceneStore((s) => s.autoRotate)
  const setAutoRotate = useSceneStore((s) => s.setAutoRotate)
  const modelYaw = useSceneStore((s) => s.modelYaw)
  const setModelYaw = useSceneStore((s) => s.setModelYaw)
  const modelPitch = useSceneStore((s) => s.modelPitch)
  const setModelPitch = useSceneStore((s) => s.setModelPitch)
  const resetModelOrientation = useSceneStore((s) => s.resetModelOrientation)
  const referenceLengthM = useSceneStore((s) => s.referenceLengthM)
  const setReferenceLengthM = useSceneStore((s) => s.setReferenceLengthM)
  const model = useSceneStore((s) => s.model)

  return (
    <aside
      className={`fixed right-0 top-0 z-20 h-full w-[19rem] max-w-[88vw] transform overflow-y-auto bg-slate-950/85 pb-8 pt-20 shadow-2xl backdrop-blur-md ring-1 ring-white/10 transition-transform duration-300 no-scrollbar ${
        panelOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      <Section title="Wind">
        <Row label="Speed" value={`${windSpeed.toFixed(0)} m/s`}>
          <input type="range" min={0} max={60} step={1} value={windSpeed} onChange={(e) => setWindSpeed(Number(e.target.value))} className="w-full" />
        </Row>
      </Section>

      <Section title="Visualization">
        <div className="mb-3 grid grid-cols-3 gap-1.5">
          {VIZ_MODES.map((m) => (
            <button
              key={m.id}
              onClick={() => setVizMode(m.id)}
              className={`rounded-lg px-2 py-1.5 text-[11px] font-medium transition ${
                vizMode === m.id ? 'bg-sky-500 text-white' : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
        <Row label="Density" value={`${Math.round(particleDensity * 100)}%`}>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={particleDensity}
            onChange={(e) => setParticleDensity(Number(e.target.value))}
            className="w-full"
          />
        </Row>
        <div className="mt-2.5 space-y-1.5">
          <Toggle checked={showPressure} onChange={setShowPressure} label="Surface pressure heatmap" />
          <Toggle checked={showTunnel} onChange={setShowTunnel} label="Show tunnel enclosure" />
        </div>
      </Section>

      <Section title="Model orientation">
        <Row label="Yaw" value={`${Math.round((modelYaw * 180) / Math.PI)}°`}>
          <input
            type="range"
            min={-Math.PI}
            max={Math.PI}
            step={0.01}
            value={modelYaw}
            onChange={(e) => setModelYaw(Number(e.target.value))}
            className="w-full"
            disabled={autoRotate}
          />
        </Row>
        <Row label="Pitch" value={`${Math.round((modelPitch * 180) / Math.PI)}°`}>
          <input
            type="range"
            min={-Math.PI / 2}
            max={Math.PI / 2}
            step={0.01}
            value={modelPitch}
            onChange={(e) => setModelPitch(Number(e.target.value))}
            className="w-full"
          />
        </Row>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5">
          <Toggle checked={autoRotate} onChange={setAutoRotate} label="Auto-rotate" />
          <button
            onClick={resetModelOrientation}
            className="rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-200 transition hover:bg-white/10"
          >
            Reset orientation
          </button>
        </div>
      </Section>

      <Section title="Scale reference">
        <Row label="Real-world length" value={`${referenceLengthM.toFixed(1)} m`}>
          <input
            type="range"
            min={0.1}
            max={80}
            step={0.1}
            value={referenceLengthM}
            onChange={(e) => setReferenceLengthM(Number(e.target.value))}
            className="w-full"
          />
        </Row>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          Sets the model&apos;s longest dimension in meters so the frontal-area / Cd estimate has real units. Meshy exports have
          arbitrary scale — adjust this to match your object (e.g. a car ≈ 4.5 m).
        </p>
        {!model && <p className="mt-2 text-[11px] text-amber-400/80">Load a model to apply this.</p>}
      </Section>
    </aside>
  )
}
