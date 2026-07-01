import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useSceneStore } from '../store/sceneStore'
import { useFlowContext } from './FlowContext'
import { buildCollisionBVH } from '../lib/flowField'
import { estimateAero } from '../lib/aeroEstimate'
import { createPressureMaterial, type PressureMaterial } from '../lib/pressureMaterial'
import { WORLD_WIND_DIR } from '../lib/constants'

const AERO_UPDATE_INTERVAL_MS = 400

export function ModelStage() {
  const model = useSceneStore((s) => s.model)
  const showPressure = useSceneStore((s) => s.showPressure)
  const setAero = useSceneStore((s) => s.setAero)
  const { groupRef, bvhRef, boundsRef } = useFlowContext()

  const originalMaterials = useRef(new Map<THREE.Mesh, THREE.Material | THREE.Material[]>())
  const pressureMaterialRef = useRef<PressureMaterial | null>(null)

  // Build the collision BVH once per model, in the model's own local space
  // (before the rotating group's rotation is applied), so per-frame flow
  // queries just need a single matrix transform rather than a full rebuild.
  useEffect(() => {
    if (!model) {
      bvhRef.current = null
      return
    }
    bvhRef.current = buildCollisionBVH(model.object)
    return () => {
      bvhRef.current = null
    }
  }, [model, bvhRef])

  // Swap in/out the pressure-heatmap shader material
  useEffect(() => {
    if (!model) return
    const object = model.object
    if (showPressure) {
      if (!pressureMaterialRef.current) {
        pressureMaterialRef.current = createPressureMaterial(WORLD_WIND_DIR)
      }
      const mat = pressureMaterialRef.current
      object.traverse((child) => {
        const mesh = child as THREE.Mesh
        if ((mesh as THREE.Mesh).isMesh) {
          if (!originalMaterials.current.has(mesh)) {
            originalMaterials.current.set(mesh, mesh.material)
          }
          mesh.material = mat
        }
      })
    } else {
      object.traverse((child) => {
        const mesh = child as THREE.Mesh
        if ((mesh as THREE.Mesh).isMesh) {
          const orig = originalMaterials.current.get(mesh)
          if (orig) mesh.material = orig
        }
      })
    }
  }, [model, showPressure])

  // Periodically recompute world-space bounds (for the wake effect) and the
  // approximate aero readouts. Fixed cadence rather than reacting to every
  // rotation change keeps this cheap during auto-rotate or drag-to-spin.
  useEffect(() => {
    if (!model) {
      boundsRef.current = null
      setAero(null)
      return
    }

    const tick = () => {
      const object = model.object
      object.updateMatrixWorld(true)
      const box = new THREE.Box3().setFromObject(object)
      const center = new THREE.Vector3()
      box.getCenter(center)
      const size = new THREE.Vector3()
      box.getSize(size)
      boundsRef.current = { center, size, radius: size.length() / 2 }

      const aero = estimateAero(object, WORLD_WIND_DIR, model.sizeMeters)
      setAero(aero)
    }

    tick()
    const id = window.setInterval(tick, AERO_UPDATE_INTERVAL_MS)
    return () => window.clearInterval(id)
  }, [model, boundsRef, setAero])

  const spinRef = useRef(0)
  useFrame((_state, delta) => {
    const group = groupRef.current
    if (!group) return
    const { modelYaw, modelPitch, autoRotate } = useSceneStore.getState()
    if (autoRotate) {
      spinRef.current += delta * 0.4
      group.rotation.y = modelYaw + spinRef.current
    } else {
      spinRef.current = 0
      group.rotation.y = modelYaw
    }
    group.rotation.x = modelPitch
  })

  if (!model) return null

  return (
    <group ref={groupRef}>
      <primitive object={model.object} />
    </group>
  )
}
