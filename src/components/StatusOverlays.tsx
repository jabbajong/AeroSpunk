import { useSceneStore } from '../store/sceneStore'
import { useImportContext } from './ImportManager'
import { SUPPORTED_EXTENSIONS } from '../lib/modelLoader'

export function EmptyState() {
  const model = useSceneStore((s) => s.model)
  const loading = useSceneStore((s) => s.loading)
  const { openPicker } = useImportContext()

  if (model || loading) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex items-center justify-center px-6">
      <div className="pointer-events-auto max-w-sm rounded-2xl bg-slate-950/70 p-6 text-center shadow-2xl ring-1 ring-white/10 backdrop-blur-md">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-sky-500/15">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="text-sky-300">
            <path d="M3 12h4l3-8 4 16 3-8h4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h2 className="text-base font-semibold text-slate-100">Load a 3D model to begin</h2>
        <p className="mt-1.5 text-sm text-slate-400">
          Drag &amp; drop a file anywhere, or tap the button below. Export Meshy AI / Blender models as{' '}
          <span className="font-medium text-slate-300">glTF Binary (.glb)</span> for the best results.
        </p>
        <button
          onClick={openPicker}
          className="mt-4 w-full rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-sky-500/20 transition hover:bg-sky-400 active:scale-95"
        >
          Load Model
        </button>
        <p className="mt-3 text-[11px] text-slate-500">Supported: {SUPPORTED_EXTENSIONS.map((e) => `.${e}`).join(' · ')}</p>
      </div>
    </div>
  )
}

export function LoadingOverlay() {
  const loading = useSceneStore((s) => s.loading)
  if (!loading) return null
  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-slate-950/40 backdrop-blur-sm">
      <div className="flex flex-col items-center gap-3 rounded-2xl bg-slate-950/80 px-6 py-5 ring-1 ring-white/10">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-400 border-t-transparent" />
        <p className="text-sm text-slate-300">Importing model…</p>
      </div>
    </div>
  )
}

export function ErrorToast() {
  const loadError = useSceneStore((s) => s.loadError)
  const setLoadError = useSceneStore((s) => s.setLoadError)
  if (!loadError) return null
  return (
    <div className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-xl bg-red-950/90 px-4 py-3 text-sm text-red-200 shadow-2xl ring-1 ring-red-500/30 sm:bottom-4 sm:left-4 sm:right-auto">
      <div className="flex items-start gap-2">
        <span className="mt-0.5">⚠️</span>
        <div className="flex-1">{loadError}</div>
        <button onClick={() => setLoadError(null)} className="text-red-300 hover:text-red-100" aria-label="Dismiss">
          ✕
        </button>
      </div>
    </div>
  )
}
