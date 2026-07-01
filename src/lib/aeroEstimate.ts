import * as THREE from 'three'
import type { AeroReadout } from '../store/sceneStore'

const RES = 128

let renderer: THREE.WebGLRenderer | null = null
let renderTarget: THREE.WebGLRenderTarget | null = null
let pixelBuf: Uint8Array | null = null
const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -50, 50)
const silhouetteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false })

function ensureRenderer() {
  if (!renderer) {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, preserveDrawingBuffer: false })
    renderer.setSize(RES, RES)
    renderTarget = new THREE.WebGLRenderTarget(RES, RES)
    pixelBuf = new Uint8Array(RES * RES * 4)
  }
  return renderer
}

/**
 * Collects every object in `root` that should be hidden for an isolated
 * silhouette render of `object` — i.e. everything except `object` itself,
 * its descendants, and its ancestor chain (hiding an ancestor would also
 * hide `object`, since three.js skips a subtree once it hits a hidden node).
 */
function collectOutsiders(root: THREE.Object3D, object: THREE.Object3D, out: THREE.Object3D[]) {
  const keep = new Set<THREE.Object3D>()
  object.traverse((n) => keep.add(n))
  let ancestor: THREE.Object3D | null = object
  while (ancestor) {
    keep.add(ancestor)
    ancestor = ancestor.parent
  }
  root.traverse((n) => {
    if (!keep.has(n)) out.push(n)
  })
}

/**
 * Estimates frontal area (m^2) by orthographically rasterizing the model's
 * silhouette from the wind direction and counting covered pixels. This is a
 * cheap approximation that works for arbitrary/concave geometry without a
 * full analytical projection.
 *
 * Renders the model's *actual* live scene (with every other object briefly
 * hidden) rather than reparenting it into a scratch scene — reparenting via
 * `Object3D.add()` would silently detach the model from the real scene graph
 * since a three.js object can only have one parent at a time.
 */
export function estimateFrontalArea(object: THREE.Object3D, windDir: THREE.Vector3, sizeMeters: THREE.Vector3): number {
  const r = ensureRenderer()
  if (!r || !renderTarget || !pixelBuf) return 0

  object.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(object)
  const size = new THREE.Vector3()
  box.getSize(size)
  const center = new THREE.Vector3()
  box.getCenter(center)
  const radius = Math.max(size.length() / 2, 0.01)

  camera.left = -radius
  camera.right = radius
  camera.top = radius
  camera.bottom = -radius
  camera.near = -radius * 2
  camera.far = radius * 2
  camera.position.copy(center).addScaledVector(windDir, -radius * 1.5)
  camera.up.set(0, 1, 0)
  if (Math.abs(windDir.y) > 0.99) camera.up.set(0, 0, 1)
  camera.lookAt(center)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)

  let root: THREE.Object3D = object
  while (root.parent) root = root.parent

  const outsiders: THREE.Object3D[] = []
  collectOutsiders(root, object, outsiders)
  const hiddenState = outsiders.map((o) => o.visible)
  outsiders.forEach((o) => {
    o.visible = false
  })

  const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>()
  object.traverse((child) => {
    const mesh = child as THREE.Mesh
    if ((mesh as THREE.Mesh).isMesh) {
      originalMaterials.set(mesh, mesh.material)
      mesh.material = silhouetteMat
    }
  })

  const originalBackground = (root as THREE.Scene).background ?? null
  const originalFog = (root as THREE.Scene).fog ?? null
  ;(root as THREE.Scene).background = null
  ;(root as THREE.Scene).fog = null

  r.setRenderTarget(renderTarget)
  r.setClearColor(0x000000, 1)
  r.clear()
  r.render(root, camera)
  r.readRenderTargetPixels(renderTarget, 0, 0, RES, RES, pixelBuf)
  r.setRenderTarget(null)

  ;(root as THREE.Scene).background = originalBackground
  ;(root as THREE.Scene).fog = originalFog
  originalMaterials.forEach((mat, mesh) => {
    mesh.material = mat
  })
  outsiders.forEach((o, i) => {
    o.visible = hiddenState[i]
  })

  let lit = 0
  for (let i = 0; i < pixelBuf.length; i += 4) {
    if (pixelBuf[i] > 10) lit++
  }
  const coverage = lit / (RES * RES)
  const pixelWorldSize = (radius * 2) / RES
  const areaWorldUnits = coverage * RES * RES * pixelWorldSize * pixelWorldSize

  // Convert from scene units to real-world meters^2 using the reference length ratio
  const currentMaxDim = Math.max(size.x, size.y, size.z) || 1
  const refMaxDim = Math.max(sizeMeters.x, sizeMeters.y, sizeMeters.z) || 1
  const metersPerUnit = refMaxDim / currentMaxDim
  return areaWorldUnits * metersPerUnit * metersPerUnit
}

/**
 * Heuristic drag-coefficient estimate derived from the body's fineness ratio
 * (length along the flow vs. an equivalent-diameter cross-section). This is
 * an educational approximation, not a CFD result — real Cd depends on
 * surface detail, boundary-layer behavior, and Reynolds number.
 */
export function estimateAero(object: THREE.Object3D, windDir: THREE.Vector3, sizeMeters: THREE.Vector3): AeroReadout {
  object.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(object)
  const size = new THREE.Vector3()
  box.getSize(size)

  const currentMaxDim = Math.max(size.x, size.y, size.z) || 1
  const refMaxDim = Math.max(sizeMeters.x, sizeMeters.y, sizeMeters.z) || 1
  const metersPerUnit = refMaxDim / currentMaxDim

  const lengthAlongFlow = Math.abs(size.x * windDir.x) + Math.abs(size.y * windDir.y) + Math.abs(size.z * windDir.z)
  const lengthM = Math.max(lengthAlongFlow * metersPerUnit, 0.01)

  const frontalAreaM2 = estimateFrontalArea(object, windDir, sizeMeters)
  const equivDiameter = 2 * Math.sqrt(Math.max(frontalAreaM2, 0.0001) / Math.PI)
  const fineness = lengthM / Math.max(equivDiameter, 0.001)

  // Smoothly interpolate between a bluff body (flat plate/cube ~1.05) and a
  // streamlined body (teardrop/airfoil ~0.045) based on fineness ratio.
  const t = THREE.MathUtils.clamp((fineness - 0.5) / 6, 0, 1)
  const eased = 1 - Math.pow(1 - t, 2.2)
  const estimatedCd = THREE.MathUtils.lerp(1.05, 0.045, eased)

  return { frontalAreaM2, estimatedCd, fineness }
}
