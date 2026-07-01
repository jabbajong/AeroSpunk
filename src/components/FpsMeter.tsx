import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useSceneStore } from '../store/sceneStore'

export function FpsMeter() {
  const frames = useRef(0)
  const last = useRef(performance.now())
  const setFps = useSceneStore((s) => s.setFps)

  useFrame(() => {
    frames.current += 1
    const now = performance.now()
    const elapsed = now - last.current
    if (elapsed >= 500) {
      setFps(Math.round((frames.current * 1000) / elapsed))
      frames.current = 0
      last.current = now
    }
  })

  return null
}
