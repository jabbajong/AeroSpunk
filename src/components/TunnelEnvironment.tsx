import * as THREE from 'three'
import { useSceneStore } from '../store/sceneStore'
import { TUNNEL_HEIGHT, TUNNEL_LENGTH, TUNNEL_WIDTH, TUNNEL_INLET_X, TUNNEL_OUTLET_X } from '../lib/constants'

const wallMat = new THREE.MeshStandardMaterial({
  color: '#0d1b2a',
  transparent: true,
  opacity: 0.12,
  side: THREE.DoubleSide,
  roughness: 0.9,
  metalness: 0,
})

const floorMat = new THREE.MeshStandardMaterial({ color: '#111820', roughness: 0.95, metalness: 0.05 })

function FanRing({ x, spin }: { x: number; spin: number }) {
  const bladeCount = 8
  const blades = Array.from({ length: bladeCount })
  return (
    <group position={[x, TUNNEL_HEIGHT / 2, 0]} rotation={[0, 0, spin]}>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[Math.min(TUNNEL_WIDTH, TUNNEL_HEIGHT) / 2 - 0.15, 0.06, 8, 48]} />
        <meshStandardMaterial color="#334155" metalness={0.6} roughness={0.4} />
      </mesh>
      {blades.map((_, i) => (
        <mesh key={i} rotation={[0, 0, (i / bladeCount) * Math.PI * 2]}>
          <boxGeometry args={[1.6, 0.12, 0.02]} />
          <meshStandardMaterial color="#475569" metalness={0.5} roughness={0.5} />
        </mesh>
      ))}
    </group>
  )
}

export function TunnelEnvironment() {
  const showTunnel = useSceneStore((s) => s.showTunnel)
  if (!showTunnel) {
    return (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color="#0b0f14" roughness={1} />
      </mesh>
    )
  }

  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[TUNNEL_LENGTH, TUNNEL_WIDTH]} />
        <primitive object={floorMat} attach="material" />
      </mesh>
      <gridHelper args={[TUNNEL_LENGTH, 22, '#1f2937', '#151b23']} position={[0, 0.001, 0]} />

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, TUNNEL_HEIGHT, 0]}>
        <planeGeometry args={[TUNNEL_LENGTH, TUNNEL_WIDTH]} />
        <primitive object={wallMat} attach="material" />
      </mesh>

      {/* Side walls */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[0, TUNNEL_HEIGHT / 2, -TUNNEL_WIDTH / 2]}>
        <planeGeometry args={[TUNNEL_LENGTH, TUNNEL_HEIGHT]} />
        <primitive object={wallMat} attach="material" />
      </mesh>
      <mesh rotation={[0, -Math.PI / 2, 0]} position={[0, TUNNEL_HEIGHT / 2, TUNNEL_WIDTH / 2]}>
        <planeGeometry args={[TUNNEL_LENGTH, TUNNEL_HEIGHT]} />
        <primitive object={wallMat} attach="material" />
      </mesh>

      <FanRing x={TUNNEL_INLET_X + 0.15} spin={Math.PI / 2} />
      <FanRing x={TUNNEL_OUTLET_X - 0.15} spin={Math.PI / 2} />
    </group>
  )
}
