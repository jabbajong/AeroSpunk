import { useEffect, useMemo, useState } from 'react'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { useSceneStore } from '../store/sceneStore'
import { useFlowContext } from './FlowContext'
import { integrateStreamlines, type StreamlinePath } from '../lib/streamlines'

function speedToColor(t: number): [number, number, number] {
  const stops: [number, number, number][] = [
    [0.15, 0.35, 0.9],
    [0.15, 0.85, 0.9],
    [0.3, 0.9, 0.35],
    [0.95, 0.85, 0.15],
    [0.95, 0.2, 0.15],
  ]
  const scaled = THREE.MathUtils.clamp(t, 0, 1) * (stops.length - 1)
  const i = Math.min(Math.floor(scaled), stops.length - 2)
  const f = scaled - i
  const a = stops[i]
  const b = stops[i + 1]
  return [THREE.MathUtils.lerp(a[0], b[0], f), THREE.MathUtils.lerp(a[1], b[1], f), THREE.MathUtils.lerp(a[2], b[2], f)]
}

/** Recomputes a static grid of streamline paths through the current flow field. */
export function StreamLines() {
  const vizMode = useSceneStore((s) => s.vizMode)
  const windSpeed = useSceneStore((s) => s.windSpeed)
  const model = useSceneStore((s) => s.model)
  const modelYaw = useSceneStore((s) => s.modelYaw)
  const modelPitch = useSceneStore((s) => s.modelPitch)
  const particleDensity = useSceneStore((s) => s.particleDensity)
  const { groupRef, bvhRef, boundsRef } = useFlowContext()
  const [paths, setPaths] = useState<StreamlinePath[]>([])
  const active = vizMode === 'streamlines' || vizMode === 'both'

  useEffect(() => {
    if (!active) return
    const group = groupRef.current
    group?.updateMatrixWorld(true)
    const groupMatrix = group ? group.matrixWorld.clone() : new THREE.Matrix4()
    const density = Math.max(4, Math.round(6 + particleDensity * 6))
    const result = integrateStreamlines({
      bvh: bvhRef.current,
      groupMatrix,
      windSpeed,
      bounds: boundsRef.current,
      seedGridY: density,
      seedGridZ: density,
      maxSteps: 220,
      stepSize: 0.14,
    })
    setPaths(result)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, model, windSpeed, modelYaw, modelPitch, particleDensity])

  const lines = useMemo(
    () =>
      paths.map((path, idx) => {
        const maxSpeed = Math.max(...path.speeds, 0.001)
        const colors = path.speeds.map((s) => speedToColor(s / (maxSpeed * 1.1 || 1)))
        return { key: idx, points: path.points, colors }
      }),
    [paths],
  )

  const opacity = vizMode === 'both' ? 0.35 : 0.85

  if (!active) return null

  return (
    <group>
      {lines.map((line) => (
        <Line key={line.key} points={line.points} vertexColors={line.colors} lineWidth={1.4} transparent opacity={opacity} />
      ))}
    </group>
  )
}
