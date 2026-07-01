import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { MTLLoader } from 'three/examples/jsm/loaders/MTLLoader.js'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { MeshoptDecoder } from 'meshoptimizer'

export const SUPPORTED_EXTENSIONS = ['glb', 'gltf', 'obj', 'fbx']

export class UnsupportedFileError extends Error {}

function extOf(name: string) {
  return name.split('.').pop()?.toLowerCase() ?? ''
}

/**
 * Loads a model from one or more dropped/picked files. Supports multi-file
 * drops (e.g. a .gltf + .bin + textures folder, or .obj + .mtl + textures)
 * by resolving relative resource paths against blob URLs for the sibling files.
 */
export async function loadModelFromFiles(files: File[]): Promise<{ object: THREE.Object3D; name: string }> {
  if (files.length === 0) throw new UnsupportedFileError('No files provided')

  const byLowerName = new Map<string, File>()
  for (const f of files) {
    // Keep just the base filename for matching relative refs (webkitRelativePath may include folders)
    const base = (f.webkitRelativePath || f.name).split('/').pop() ?? f.name
    byLowerName.set(base.toLowerCase(), f)
  }

  const objectUrls: string[] = []
  const urlFor = (file: File) => {
    const url = URL.createObjectURL(file)
    objectUrls.push(url)
    return url
  }

  const manager = new THREE.LoadingManager()
  manager.setURLModifier((url) => {
    // Already a blob/data URL, leave it
    if (url.startsWith('blob:') || url.startsWith('data:')) return url
    const clean = decodeURIComponent(url.split('/').pop() ?? url)
    const match = byLowerName.get(clean.toLowerCase())
    if (match) return urlFor(match)
    return url
  })

  const mainFile =
    files.find((f) => extOf(f.name) === 'glb') ||
    files.find((f) => extOf(f.name) === 'gltf') ||
    files.find((f) => extOf(f.name) === 'obj') ||
    files.find((f) => extOf(f.name) === 'fbx')

  if (!mainFile) {
    throw new UnsupportedFileError(
      `No supported model file found. Supported: ${SUPPORTED_EXTENSIONS.join(', ')}. ` +
        `Note: raw Blender ".blend" files must be exported to .glb first.`,
    )
  }

  const ext = extOf(mainFile.name)
  const mainUrl = urlFor(mainFile)
  const name = mainFile.name.replace(/\.[^/.]+$/, '')

  try {
    let object: THREE.Object3D

    if (ext === 'glb' || ext === 'gltf') {
      const loader = new GLTFLoader(manager)
      loader.setMeshoptDecoder(MeshoptDecoder)
      const gltf = await loader.loadAsync(mainUrl)
      object = gltf.scene
    } else if (ext === 'obj') {
      const mtlFile = files.find((f) => extOf(f.name) === 'mtl')
      let materials: ReturnType<MTLLoader['parse']> | undefined
      if (mtlFile) {
        const mtlLoader = new MTLLoader(manager)
        const mtlText = await mtlFile.text()
        materials = mtlLoader.parse(mtlText, '')
        materials.preload()
      }
      const objLoader = new OBJLoader(manager)
      if (materials) objLoader.setMaterials(materials)
      object = await objLoader.loadAsync(mainUrl)
    } else if (ext === 'fbx') {
      const loader = new FBXLoader(manager)
      object = await loader.loadAsync(mainUrl)
    } else {
      throw new UnsupportedFileError(`Unsupported file type ".${ext}"`)
    }

    return { object, name }
  } finally {
    // Revoke after a tick so any pending texture fetches on blob URLs complete
    setTimeout(() => objectUrls.forEach((u) => URL.revokeObjectURL(u)), 10_000)
  }
}

/** Centers the object at the origin and scales it to fit within targetSize (largest dimension). */
export function normalizeModel(object: THREE.Object3D, targetSize = 3) {
  object.updateMatrixWorld(true)
  const box = new THREE.Box3().setFromObject(object)
  const size = new THREE.Vector3()
  box.getSize(size)
  const center = new THREE.Vector3()
  box.getCenter(center)

  const maxDim = Math.max(size.x, size.y, size.z) || 1
  const scale = targetSize / maxDim
  object.scale.setScalar(scale)

  object.updateMatrixWorld(true)
  const scaledBox = new THREE.Box3().setFromObject(object)
  const scaledCenter = new THREE.Vector3()
  scaledBox.getCenter(scaledCenter)
  const scaledMin = scaledBox.min

  object.position.x -= scaledCenter.x
  object.position.z -= scaledCenter.z
  object.position.y -= scaledMin.y // rest on the floor

  object.updateMatrixWorld(true)
  return { originalSize: size }
}

export function countTriangles(object: THREE.Object3D) {
  let count = 0
  object.traverse((child) => {
    const mesh = child as THREE.Mesh
    if ((mesh as THREE.Mesh).isMesh && mesh.geometry) {
      const geom = mesh.geometry
      if (geom.index) count += geom.index.count / 3
      else if (geom.attributes.position) count += geom.attributes.position.count / 3
    }
  })
  return Math.round(count)
}

export function ensureShadowsAndMaterials(object: THREE.Object3D) {
  object.traverse((child) => {
    const mesh = child as THREE.Mesh
    if ((mesh as THREE.Mesh).isMesh) {
      mesh.castShadow = true
      mesh.receiveShadow = true
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
      for (const m of mats) {
        const mat = m as THREE.Material & { side?: THREE.Side }
        if (mat) mat.side = THREE.FrontSide
      }
    }
  })
}
