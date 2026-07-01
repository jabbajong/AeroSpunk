import { createContext, useContext, useRef, type MutableRefObject, type ReactNode, type RefObject } from 'react'
import * as THREE from 'three'
import type { MeshBVH } from 'three-mesh-bvh'

export interface WorldBounds {
  center: THREE.Vector3
  size: THREE.Vector3
  radius: number
}

interface FlowContextValue {
  groupRef: RefObject<THREE.Group | null>
  bvhRef: MutableRefObject<MeshBVH | null>
  boundsRef: MutableRefObject<WorldBounds | null>
}

const FlowContext = createContext<FlowContextValue | null>(null)

export function FlowProvider({ children }: { children: ReactNode }) {
  const groupRef = useRef<THREE.Group | null>(null)
  const bvhRef = useRef<MeshBVH | null>(null)
  const boundsRef = useRef<WorldBounds | null>(null)
  return <FlowContext.Provider value={{ groupRef, bvhRef, boundsRef }}>{children}</FlowContext.Provider>
}

export function useFlowContext() {
  const ctx = useContext(FlowContext)
  if (!ctx) throw new Error('useFlowContext must be used within a FlowProvider')
  return ctx
}
