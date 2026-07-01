import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useSceneStore } from '../store/sceneStore'
import { loadModelFromFiles, normalizeModel, countTriangles, ensureShadowsAndMaterials, SUPPORTED_EXTENSIONS } from '../lib/modelLoader'

interface ImportContextValue {
  openPicker: () => void
  dragActive: boolean
}

const ImportContext = createContext<ImportContextValue | null>(null)

export function useImportContext() {
  const ctx = useContext(ImportContext)
  if (!ctx) throw new Error('useImportContext must be used within an ImportManager')
  return ctx
}

const STAGE_SIZE = 3

export function ImportManager({ children }: { children: ReactNode }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragActive, setDragActive] = useState(false)
  const dragDepth = useRef(0)
  const setModel = useSceneStore((s) => s.setModel)
  const setLoading = useSceneStore((s) => s.setLoading)
  const setLoadError = useSceneStore((s) => s.setLoadError)

  const importFiles = useCallback(
    async (files: File[]) => {
      setLoading(true)
      setLoadError(null)
      try {
        const { object, name } = await loadModelFromFiles(files)
        ensureShadowsAndMaterials(object)
        const { originalSize } = normalizeModel(object, STAGE_SIZE)
        const triangleCount = countTriangles(object)

        const referenceLengthM = useSceneStore.getState().referenceLengthM
        const maxDim = Math.max(originalSize.x, originalSize.y, originalSize.z) || 1
        const metersScale = referenceLengthM / maxDim
        const sizeMeters = originalSize.clone().multiplyScalar(metersScale)

        setModel({ object, name, triangleCount, sizeMeters })
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : 'Failed to load model.')
      } finally {
        setLoading(false)
      }
    },
    [setModel, setLoading, setLoadError],
  )

  useEffect(() => {
    const onDragEnter = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      dragDepth.current += 1
      setDragActive(true)
    }
    const onDragOver = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
    }
    const onDragLeave = (e: DragEvent) => {
      if (!e.dataTransfer?.types.includes('Files')) return
      e.preventDefault()
      dragDepth.current = Math.max(0, dragDepth.current - 1)
      if (dragDepth.current === 0) setDragActive(false)
    }
    const onDrop = (e: DragEvent) => {
      e.preventDefault()
      dragDepth.current = 0
      setDragActive(false)
      const files = Array.from(e.dataTransfer?.files ?? [])
      if (files.length) void importFiles(files)
    }
    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
    }
  }, [importFiles])

  const openPicker = useCallback(() => inputRef.current?.click(), [])

  return (
    <ImportContext.Provider value={{ openPicker, dragActive }}>
      {children}
      <input
        ref={inputRef}
        type="file"
        multiple
        accept=".glb,.gltf,.obj,.fbx,.bin,.mtl,.jpg,.jpeg,.png,.webp,.ktx2"
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? [])
          if (files.length) void importFiles(files)
          e.target.value = ''
        }}
      />
      {dragActive && (
        <div className="pointer-events-none fixed inset-0 z-[100] flex items-center justify-center border-4 border-dashed border-sky-400/80 bg-sky-500/10 backdrop-blur-sm">
          <div className="rounded-2xl bg-slate-900/90 px-8 py-6 text-center shadow-2xl">
            <p className="text-lg font-semibold text-sky-300">Drop to import</p>
            <p className="mt-1 text-sm text-slate-400">{SUPPORTED_EXTENSIONS.map((e) => `.${e}`).join('  ·  ')}</p>
          </div>
        </div>
      )}
    </ImportContext.Provider>
  )
}
