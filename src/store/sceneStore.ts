import { create } from 'zustand'
import * as THREE from 'three'

export type VizMode = 'particles' | 'streamlines' | 'both'

export interface LoadedModel {
  object: THREE.Object3D
  name: string
  triangleCount: number
  sizeMeters: THREE.Vector3
}

export interface AeroReadout {
  frontalAreaM2: number
  estimatedCd: number
  fineness: number
}

interface SceneState {
  model: LoadedModel | null
  loading: boolean
  loadError: string | null

  windSpeed: number // m/s
  vizMode: VizMode
  particleDensity: number // 0..1, scales particle count
  showPressure: boolean
  showTunnel: boolean
  autoRotate: boolean
  modelYaw: number
  modelPitch: number
  referenceLengthM: number

  aero: AeroReadout | null
  fps: number

  panelOpen: boolean

  setModel: (model: LoadedModel | null) => void
  setLoading: (loading: boolean) => void
  setLoadError: (err: string | null) => void
  setWindSpeed: (v: number) => void
  setVizMode: (m: VizMode) => void
  setParticleDensity: (v: number) => void
  setShowPressure: (v: boolean) => void
  setShowTunnel: (v: boolean) => void
  setAutoRotate: (v: boolean) => void
  setModelYaw: (v: number) => void
  setModelPitch: (v: number) => void
  setReferenceLengthM: (v: number) => void
  setAero: (aero: AeroReadout | null) => void
  setFps: (fps: number) => void
  setPanelOpen: (v: boolean) => void
  resetModelOrientation: () => void
}

export const useSceneStore = create<SceneState>((set) => ({
  model: null,
  loading: false,
  loadError: null,

  windSpeed: 20,
  vizMode: 'particles',
  particleDensity: typeof navigator !== 'undefined' && /Mobi|Android/i.test(navigator.userAgent) ? 0.4 : 0.75,
  showPressure: false,
  showTunnel: true,
  autoRotate: false,
  modelYaw: 0,
  modelPitch: 0,
  referenceLengthM: 4,

  aero: null,
  fps: 0,

  panelOpen: typeof window !== 'undefined' ? window.innerWidth >= 768 : true,

  setModel: (model) => set({ model }),
  setLoading: (loading) => set({ loading }),
  setLoadError: (loadError) => set({ loadError }),
  setWindSpeed: (windSpeed) => set({ windSpeed }),
  setVizMode: (vizMode) => set({ vizMode }),
  setParticleDensity: (particleDensity) => set({ particleDensity }),
  setShowPressure: (showPressure) => set({ showPressure }),
  setShowTunnel: (showTunnel) => set({ showTunnel }),
  setAutoRotate: (autoRotate) => set({ autoRotate }),
  setModelYaw: (modelYaw) => set({ modelYaw }),
  setModelPitch: (modelPitch) => set({ modelPitch }),
  setReferenceLengthM: (referenceLengthM) => set({ referenceLengthM }),
  setAero: (aero) => set({ aero }),
  setFps: (fps) => set({ fps }),
  setPanelOpen: (panelOpen) => set({ panelOpen }),
  resetModelOrientation: () => set({ modelYaw: 0, modelPitch: 0 }),
}))
