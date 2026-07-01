import * as THREE from 'three'
import { MeshBVH, StaticGeometryGenerator } from 'three-mesh-bvh'

/**
 * Builds a bounds tree (BVH) from a model's local-space geometry so we can
 * cheaply query "distance to nearest surface point" for every flow particle
 * each frame. This drives a lightweight potential-flow-style deflection —
 * it is a visual approximation of airflow, not a Navier-Stokes solver.
 */
export function buildCollisionBVH(object: THREE.Object3D): MeshBVH | null {
  const meshes: THREE.Mesh[] = []
  object.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) meshes.push(child as THREE.Mesh)
  })
  if (meshes.length === 0) return null

  object.updateMatrixWorld(true)
  const generator = new StaticGeometryGenerator(meshes)
  generator.attributes = ['position']
  const mergedGeometry = generator.generate()
  return new MeshBVH(mergedGeometry, { maxLeafSize: 8 })
}

export interface FreestreamOptions {
  windSpeed: number
  windDir: THREE.Vector3 // normalized, world space
  wakeCenter: THREE.Vector3
  wakeRadius: number
  wakeLength: number
  time: number
}

const _tmp = new THREE.Vector3()

/** Base freestream velocity plus a turbulent low-pressure wake behind the model, in world space. */
export function sampleFreestream(pos: THREE.Vector3, out: THREE.Vector3, opts: FreestreamOptions) {
  out.copy(opts.windDir).multiplyScalar(opts.windSpeed)

  _tmp.copy(pos).sub(opts.wakeCenter)
  const downstream = _tmp.dot(opts.windDir)
  if (opts.wakeRadius <= 0 || opts.wakeLength <= 0) return out
  if (downstream > 0 && downstream < opts.wakeLength) {
    const lateral = _tmp.addScaledVector(opts.windDir, -downstream).length()
    if (lateral < opts.wakeRadius) {
      const axialT = downstream / opts.wakeLength
      const lateralT = 1 - lateral / opts.wakeRadius
      const strength = lateralT * (1 - axialT * 0.6)
      const n =
        Math.sin(pos.x * 3.1 + opts.time * 4) * Math.cos(pos.y * 2.7 - opts.time * 3.3) +
        Math.sin(pos.z * 4.2 - opts.time * 5.1) * 0.6
      out.multiplyScalar(1 - 0.45 * strength)
      out.x += n * strength * opts.windSpeed * 0.18
      out.y += Math.cos(pos.z * 3.5 + opts.time * 3.7) * strength * opts.windSpeed * 0.12
      out.z += Math.sin(pos.x * 2.9 - opts.time * 2.6) * strength * opts.windSpeed * 0.12
    }
  }
  return out
}

export interface DeflectionOptions {
  bvh: MeshBVH
  influenceRadius: number
  deflectionStrength: number
  windSpeed: number
}

const _closest = { point: new THREE.Vector3(), distance: 0, faceIndex: 0 }
const _push = new THREE.Vector3()

/**
 * Surface deflection velocity contribution in the same space as `localPos`
 * (typically the model's local space). Returns the boundary-layer damping
 * factor in [0, 1] (0 = no damping, 1 = fully damped at the surface) via the
 * return value so the caller can apply it to the total velocity.
 */
export function sampleDeflection(localPos: THREE.Vector3, out: THREE.Vector3, opts: DeflectionOptions): number {
  out.set(0, 0, 0)
  const hit = opts.bvh.closestPointToPoint(localPos, _closest, 0, opts.influenceRadius)
  if (!hit) return 0

  const dist = Math.max(_closest.distance, 0.0001)
  if (dist >= opts.influenceRadius) return 0

  _push.copy(localPos).sub(_closest.point).normalize()
  const t = 1 - dist / opts.influenceRadius
  const falloff = t * t
  out.copy(_push).multiplyScalar(opts.windSpeed * opts.deflectionStrength * falloff)
  return falloff
}
