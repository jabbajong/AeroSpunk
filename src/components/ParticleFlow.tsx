import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useSceneStore } from '../store/sceneStore'
import { useFlowContext } from './FlowContext'
import { sampleFreestream, sampleDeflection } from '../lib/flowField'
import { MAX_PARTICLES, TUNNEL_HEIGHT, TUNNEL_INLET_X, TUNNEL_LENGTH, TUNNEL_WIDTH, WORLD_WIND_DIR } from '../lib/constants'

const SPAWN_MARGIN = 0.4

// Blue (slow) -> cyan -> green -> yellow -> red (fast), schlieren-style speed coloring
function speedColor(t: number, out: THREE.Color) {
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
  out.setRGB(THREE.MathUtils.lerp(a[0], b[0], f), THREE.MathUtils.lerp(a[1], b[1], f), THREE.MathUtils.lerp(a[2], b[2], f))
}

function randomSpawn(out: THREE.Vector3) {
  out.set(
    TUNNEL_INLET_X + SPAWN_MARGIN + Math.random() * 0.5,
    0.15 + Math.random() * (TUNNEL_HEIGHT - 0.3),
    (Math.random() - 0.5) * (TUNNEL_WIDTH - 0.6),
  )
}

export function ParticleFlow() {
  const windSpeed = useSceneStore((s) => s.windSpeed)
  const vizMode = useSceneStore((s) => s.vizMode)
  const particleDensity = useSceneStore((s) => s.particleDensity)
  const { groupRef, bvhRef, boundsRef } = useFlowContext()

  const geometryRef = useRef<THREE.BufferGeometry>(null)
  const positions = useMemo(() => new Float32Array(MAX_PARTICLES * 3), [])
  const colors = useMemo(() => new Float32Array(MAX_PARTICLES * 3), [])
  const velocities = useRef(new Float32Array(MAX_PARTICLES * 3))
  const initialized = useRef(false)

  const activeCount = Math.max(50, Math.round(MAX_PARTICLES * particleDensity))

  useEffect(() => {
    if (initialized.current) return
    const p = new THREE.Vector3()
    for (let i = 0; i < MAX_PARTICLES; i++) {
      randomSpawn(p)
      // Scatter initial x across the whole tunnel so it isn't empty on load
      p.x = TUNNEL_INLET_X + Math.random() * TUNNEL_LENGTH
      positions[i * 3] = p.x
      positions[i * 3 + 1] = p.y
      positions[i * 3 + 2] = p.z
      velocities.current[i * 3] = WORLD_WIND_DIR.x
      velocities.current[i * 3 + 1] = 0
      velocities.current[i * 3 + 2] = 0
      colors[i * 3] = 0.2
      colors[i * 3 + 1] = 0.5
      colors[i * 3 + 2] = 0.9
    }
    initialized.current = true
  }, [colors, positions])

  const scratchPos = useMemo(() => new THREE.Vector3(), [])
  const scratchLocal = useMemo(() => new THREE.Vector3(), [])
  const scratchVel = useMemo(() => new THREE.Vector3(), [])
  const scratchDeflection = useMemo(() => new THREE.Vector3(), [])
  const invMatrix = useMemo(() => new THREE.Matrix4(), [])
  const groupMatrix = useMemo(() => new THREE.Matrix4(), [])
  const color = useMemo(() => new THREE.Color(), [])
  const wakeCenter = useMemo(() => new THREE.Vector3(), [])

  useFrame((_state, rawDelta) => {
    if (vizMode === 'streamlines') return // static streamlines rendered by StreamLines component
    const delta = Math.min(rawDelta, 1 / 20)
    const geom = geometryRef.current
    if (!geom) return

    const group = groupRef.current
    const bvh = bvhRef.current
    const bounds = boundsRef.current
    const hasCollision = !!(group && bvh)
    if (hasCollision && group) {
      groupMatrix.copy(group.matrixWorld)
      invMatrix.copy(groupMatrix).invert()
    }

    if (bounds) wakeCenter.copy(bounds.center)
    const wakeRadius = bounds ? Math.max(bounds.size.y, bounds.size.z) * 0.7 + 0.3 : 1
    const influenceRadius = bounds ? Math.max(bounds.radius * 0.35, 0.4) : 0.6
    const wakeLength = bounds ? bounds.size.x * 2.5 + 1 : 4

    for (let i = 0; i < activeCount; i++) {
      const ix = i * 3
      scratchPos.set(positions[ix], positions[ix + 1], positions[ix + 2])

      sampleFreestream(scratchPos, scratchVel, {
        windSpeed,
        windDir: WORLD_WIND_DIR,
        wakeCenter,
        wakeRadius,
        wakeLength,
        time: _state.clock.elapsedTime,
      })

      if (hasCollision && bvh) {
        scratchLocal.copy(scratchPos).applyMatrix4(invMatrix)
        const deflectionLocal = scratchDeflection
        const damping = sampleDeflection(scratchLocal, deflectionLocal, {
          bvh,
          influenceRadius,
          deflectionStrength: 1.1,
          windSpeed,
        })
        deflectionLocal.transformDirection(groupMatrix)
        scratchVel.add(deflectionLocal)
        if (damping > 0) scratchVel.multiplyScalar(THREE.MathUtils.lerp(1, 0.15, damping))
      }

      velocities.current[ix] = scratchVel.x
      velocities.current[ix + 1] = scratchVel.y
      velocities.current[ix + 2] = scratchVel.z

      positions[ix] += scratchVel.x * delta
      positions[ix + 1] += scratchVel.y * delta
      positions[ix + 2] += scratchVel.z * delta

      const speedT = scratchVel.length() / Math.max(windSpeed * 1.6, 0.001)
      speedColor(speedT, color)
      colors[ix] = color.r
      colors[ix + 1] = color.g
      colors[ix + 2] = color.b

      if (
        positions[ix] > TUNNEL_INLET_X + TUNNEL_LENGTH ||
        Math.abs(positions[ix + 2]) > TUNNEL_WIDTH / 2 ||
        positions[ix + 1] < 0 ||
        positions[ix + 1] > TUNNEL_HEIGHT
      ) {
        scratchPos.set(0, 0, 0)
        randomSpawn(scratchPos)
        positions[ix] = scratchPos.x
        positions[ix + 1] = scratchPos.y
        positions[ix + 2] = scratchPos.z
      }
    }

    const posAttr = geom.attributes.position as THREE.BufferAttribute
    const colAttr = geom.attributes.color as THREE.BufferAttribute
    posAttr.needsUpdate = true
    colAttr.needsUpdate = true
    geom.setDrawRange(0, activeCount)
  })

  if (vizMode === 'streamlines') return null

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geometryRef}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.055} vertexColors transparent opacity={0.85} sizeAttenuation depthWrite={false} />
    </points>
  )
}
