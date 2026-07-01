import * as THREE from 'three'
import type { MeshBVH } from 'three-mesh-bvh'
import { sampleFreestream, sampleDeflection } from './flowField'
import { TUNNEL_HEIGHT, TUNNEL_INLET_X, TUNNEL_LENGTH, TUNNEL_WIDTH, WORLD_WIND_DIR } from './constants'
import type { WorldBounds } from '../components/FlowContext'

export interface StreamlinePath {
  points: THREE.Vector3[]
  speeds: number[]
}

export interface StreamlineOptions {
  bvh: MeshBVH | null
  groupMatrix: THREE.Matrix4
  windSpeed: number
  bounds: WorldBounds | null
  seedGridY: number
  seedGridZ: number
  maxSteps: number
  stepSize: number
}

const invMatrix = new THREE.Matrix4()
const localPos = new THREE.Vector3()
const vel = new THREE.Vector3()
const deflection = new THREE.Vector3()

/** Traces a grid of streamlines through the current flow field by marching along the local velocity direction. */
export function integrateStreamlines(opts: StreamlineOptions): StreamlinePath[] {
  const { bvh, groupMatrix, windSpeed, bounds, seedGridY, seedGridZ, maxSteps, stepSize } = opts
  invMatrix.copy(groupMatrix).invert()

  const wakeCenter = bounds?.center ?? new THREE.Vector3()
  const wakeRadius = bounds ? Math.max(bounds.size.y, bounds.size.z) * 0.7 + 0.3 : 1
  const wakeLength = bounds ? bounds.size.x * 2.5 + 1 : 4
  const influenceRadius = bounds ? Math.max(bounds.radius * 0.35, 0.4) : 0.6

  const paths: StreamlinePath[] = []
  const yMin = 0.25
  const yMax = TUNNEL_HEIGHT - 0.25
  const zMin = -(TUNNEL_WIDTH / 2 - 0.5)
  const zMax = TUNNEL_WIDTH / 2 - 0.5

  for (let gy = 0; gy < seedGridY; gy++) {
    for (let gz = 0; gz < seedGridZ; gz++) {
      const y = seedGridY === 1 ? (yMin + yMax) / 2 : THREE.MathUtils.lerp(yMin, yMax, gy / (seedGridY - 1))
      const z = seedGridZ === 1 ? 0 : THREE.MathUtils.lerp(zMin, zMax, gz / (seedGridZ - 1))
      const pos = new THREE.Vector3(TUNNEL_INLET_X + 0.3, y, z)

      const points: THREE.Vector3[] = [pos.clone()]
      const speeds: number[] = [windSpeed]

      for (let step = 0; step < maxSteps; step++) {
        sampleFreestream(pos, vel, {
          windSpeed,
          windDir: WORLD_WIND_DIR,
          wakeCenter,
          wakeRadius,
          wakeLength,
          time: 0,
        })

        if (bvh) {
          localPos.copy(pos).applyMatrix4(invMatrix)
          const damping = sampleDeflection(localPos, deflection, {
            bvh,
            influenceRadius,
            deflectionStrength: 1.1,
            windSpeed,
          })
          deflection.transformDirection(groupMatrix)
          vel.add(deflection)
          if (damping > 0) vel.multiplyScalar(THREE.MathUtils.lerp(1, 0.15, damping))
        }

        const speed = vel.length()
        if (speed < 0.001) break
        pos.addScaledVector(vel, stepSize / speed)
        points.push(pos.clone())
        speeds.push(speed)

        if (
          pos.x > TUNNEL_INLET_X + TUNNEL_LENGTH ||
          Math.abs(pos.z) > TUNNEL_WIDTH / 2 ||
          pos.y < -0.1 ||
          pos.y > TUNNEL_HEIGHT
        ) {
          break
        }
      }

      if (points.length > 1) paths.push({ points, speeds })
    }
  }

  return paths
}
