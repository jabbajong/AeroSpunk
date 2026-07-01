import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, ContactShadows, AdaptiveDpr, BakeShadows } from '@react-three/drei'
import * as THREE from 'three'
import { FlowProvider } from './FlowContext'
import { ModelStage } from './ModelStage'
import { ParticleFlow } from './ParticleFlow'
import { StreamLines } from './StreamLines'
import { TunnelEnvironment } from './TunnelEnvironment'
import { FpsMeter } from './FpsMeter'
import { TUNNEL_HEIGHT } from '../lib/constants'

export function Scene() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: [7, 4.5, 9], fov: 45, near: 0.1, far: 200 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      className="!absolute inset-0"
    >
      <color attach="background" args={['#05070a']} />
      <fog attach="fog" args={['#05070a', 18, 34]} />

      <hemisphereLight args={['#8fb4ff', '#0a0a0f', 0.55]} />
      <directionalLight
        position={[6, 10, 4]}
        intensity={1.6}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
      />
      <directionalLight position={[-6, 4, -6]} intensity={0.35} color="#5eb4ff" />

      <Suspense fallback={null}>
        <FlowProvider>
          <TunnelEnvironment />
          <ModelStage />
          <ParticleFlow />
          <StreamLines />
        </FlowProvider>
        <ContactShadows position={[0, 0.01, 0]} opacity={0.45} scale={20} blur={2} far={4} />
      </Suspense>

      <OrbitControls
        makeDefault
        enableDamping
        dampingFactor={0.08}
        minDistance={2}
        maxDistance={30}
        target={[0, TUNNEL_HEIGHT * 0.3, 0]}
        touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }}
      />

      <AdaptiveDpr pixelated={false} />
      <BakeShadows />
      <FpsMeter />
    </Canvas>
  )
}
