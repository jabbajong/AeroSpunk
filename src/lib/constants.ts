import * as THREE from 'three'

// Wind always flows along +X in world space; the model rotates instead of the
// wind, matching how a real wind tunnel test article is yawed on a turntable.
export const WORLD_WIND_DIR = Object.freeze(new THREE.Vector3(1, 0, 0))

export const TUNNEL_LENGTH = 22
export const TUNNEL_WIDTH = 8
export const TUNNEL_HEIGHT = 6
export const TUNNEL_INLET_X = -TUNNEL_LENGTH / 2
export const TUNNEL_OUTLET_X = TUNNEL_LENGTH / 2

export const MAX_PARTICLES = 6000
