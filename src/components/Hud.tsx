import { useSceneStore } from '../store/sceneStore'

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className="font-mono text-sm text-slate-100" title={hint}>
        {value}
      </div>
    </div>
  )
}

export function Hud() {
  const model = useSceneStore((s) => s.model)
  const aero = useSceneStore((s) => s.aero)
  const fps = useSceneStore((s) => s.fps)
  const windSpeed = useSceneStore((s) => s.windSpeed)

  if (!model) return null

  return (
    <div className="pointer-events-none fixed bottom-3 left-3 z-20 max-w-[calc(100vw-1.5rem)] rounded-xl bg-slate-950/70 px-3.5 py-3 text-slate-200 shadow-xl ring-1 ring-white/10 backdrop-blur-md sm:bottom-4 sm:left-4">
      <div className="grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
        <Stat label="Wind speed" value={`${windSpeed.toFixed(0)} m/s`} />
        <Stat label="Frontal area" value={aero ? `${aero.frontalAreaM2.toFixed(2)} m²` : '—'} hint="Rasterized silhouette area facing the flow" />
        <Stat
          label="Est. Cd"
          value={aero ? aero.estimatedCd.toFixed(3) : '—'}
          hint="Heuristic estimate from body fineness ratio — not a CFD result"
        />
        <Stat label="Triangles" value={model.triangleCount.toLocaleString()} />
      </div>
      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
        <span>Cd is an educational approximation, not a fluid simulation</span>
        <span className="ml-3 font-mono">{fps} fps</span>
      </div>
    </div>
  )
}
