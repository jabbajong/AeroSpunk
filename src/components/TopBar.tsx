import { useSceneStore } from '../store/sceneStore'
import { useImportContext } from './ImportManager'

export function TopBar() {
  const model = useSceneStore((s) => s.model)
  const loading = useSceneStore((s) => s.loading)
  const panelOpen = useSceneStore((s) => s.panelOpen)
  const setPanelOpen = useSceneStore((s) => s.setPanelOpen)
  const { openPicker } = useImportContext()

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 p-3 sm:p-4">
      <div className="pointer-events-auto flex items-center gap-2 rounded-xl bg-slate-950/70 px-3 py-2 backdrop-blur-md ring-1 ring-white/10">
        <div className="h-2.5 w-2.5 rounded-full bg-sky-400 shadow-[0_0_10px_2px_rgba(56,189,248,0.7)]" />
        <span className="text-sm font-semibold tracking-wide text-slate-100">AeroSpunk</span>
        {model && <span className="hidden max-w-[10rem] truncate text-xs text-slate-400 sm:inline">· {model.name}</span>}
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        <button
          onClick={openPicker}
          disabled={loading}
          className="rounded-xl bg-sky-500 px-3 py-2 text-sm font-medium text-white shadow-lg shadow-sky-500/20 transition hover:bg-sky-400 active:scale-95 disabled:opacity-50 sm:px-4"
        >
          {loading ? 'Loading…' : 'Load Model'}
        </button>
        <button
          onClick={() => setPanelOpen(!panelOpen)}
          className="rounded-xl bg-slate-950/70 p-2.5 text-slate-200 ring-1 ring-white/10 backdrop-blur-md transition hover:bg-slate-800/80 active:scale-95"
          aria-label="Toggle controls"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>
      </div>
    </div>
  )
}
