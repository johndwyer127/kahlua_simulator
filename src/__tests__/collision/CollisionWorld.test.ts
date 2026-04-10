import { describe, it, expect, beforeEach } from 'vitest'
import * as THREE from 'three'
import { CollisionWorld } from '../../collision/CollisionWorld'

const origin = new THREE.Vector3(0, 1.7, 0)
const radius = 0.25

describe('CollisionWorld — no collision', () => {
  it('returns full delta when world is empty', () => {
    const world = new CollisionWorld()
    const result = world.sweep(origin, radius, new THREE.Vector3(1, 0, 0))
    expect(result.x).toBeCloseTo(1)
    expect(result.z).toBeCloseTo(0)
  })

  it('returns full delta when moving away from a box', () => {
    const world = new CollisionWorld()
    world.addBox(new THREE.Box3(
      new THREE.Vector3(3, 0, -0.5),
      new THREE.Vector3(5, 3, 0.5),
    ))
    const result = world.sweep(origin, radius, new THREE.Vector3(-1, 0, 0))
    expect(result.x).toBeCloseTo(-1)
    expect(result.z).toBeCloseTo(0)
  })

  it('returns full delta for diagonal movement in clear space', () => {
    const world = new CollisionWorld()
    world.addBox(new THREE.Box3(
      new THREE.Vector3(5, 0, 5),
      new THREE.Vector3(6, 3, 6),
    ))
    const result = world.sweep(origin, radius, new THREE.Vector3(0.1, 0, 0.1))
    expect(result.x).toBeCloseTo(0.1)
    expect(result.z).toBeCloseTo(0.1)
  })
})

describe('CollisionWorld — X-axis blocked', () => {
  let world: CollisionWorld

  beforeEach(() => {
    world = new CollisionWorld()
    // Box tight against the right side of the player
    world.addBox(new THREE.Box3(
      new THREE.Vector3(0.3, 0, -0.5),
      new THREE.Vector3(2, 3, 0.5),
    ))
  })

  it('zeroes result.x when moving into the box', () => {
    const result = world.sweep(origin, radius, new THREE.Vector3(1, 0, 0))
    expect(result.x).toBe(0)
  })

  it('preserves result.z when only X is blocked', () => {
    const result = world.sweep(origin, radius, new THREE.Vector3(1, 0, 0.5))
    expect(result.x).toBe(0)
    expect(result.z).toBeCloseTo(0.5)
  })
})

describe('CollisionWorld — Z-axis blocked', () => {
  let world: CollisionWorld

  beforeEach(() => {
    world = new CollisionWorld()
    world.addBox(new THREE.Box3(
      new THREE.Vector3(-0.5, 0, 0.3),
      new THREE.Vector3(0.5, 3, 2),
    ))
  })

  it('zeroes result.z when moving into the box', () => {
    const result = world.sweep(origin, radius, new THREE.Vector3(0, 0, 1))
    expect(result.z).toBe(0)
  })

  it('preserves result.x when only Z is blocked', () => {
    const result = world.sweep(origin, radius, new THREE.Vector3(0.5, 0, 1))
    expect(result.x).toBeCloseTo(0.5)
    expect(result.z).toBe(0)
  })
})

describe('CollisionWorld — both axes blocked independently', () => {
  it('zeroes both X and Z when separate boxes block each axis', () => {
    const world = new CollisionWorld()
    // Blocks X movement (to the right)
    world.addBox(new THREE.Box3(
      new THREE.Vector3(0.3, 0, -0.5),
      new THREE.Vector3(2, 3, 0.5),
    ))
    // Blocks Z movement (forward)
    world.addBox(new THREE.Box3(
      new THREE.Vector3(-0.5, 0, 0.3),
      new THREE.Vector3(0.5, 3, 2),
    ))
    const result = world.sweep(origin, radius, new THREE.Vector3(1, 0, 1))
    expect(result.x).toBe(0)
    expect(result.z).toBe(0)
  })
})

describe('CollisionWorld — addBox / addMesh', () => {
  it('addBox participates in sweep', () => {
    const world = new CollisionWorld()
    world.addBox(new THREE.Box3(
      new THREE.Vector3(0.3, 0, -1),
      new THREE.Vector3(2, 3, 1),
    ))
    const result = world.sweep(origin, radius, new THREE.Vector3(1, 0, 0))
    expect(result.x).toBe(0)
  })

  it('addMesh extracts bounds from a Mesh and blocks correctly', () => {
    const world = new CollisionWorld()
    const geo = new THREE.BoxGeometry(1, 3, 1)
    const mat = new THREE.MeshStandardMaterial()
    const m = new THREE.Mesh(geo, mat)
    m.position.set(1, 1.5, 0)
    m.updateMatrixWorld(true)
    world.addMesh(m)
    // Box extends from 0.5→1.5 in X; player at origin moving +X with radius 0.25 should collide
    const result = world.sweep(origin, radius, new THREE.Vector3(1, 0, 0))
    expect(result.x).toBe(0)
  })
})

describe('CollisionWorld — wall sliding', () => {
  it('allows sliding in X while Z is blocked', () => {
    const world = new CollisionWorld()
    // Tall wall blocking +Z path but not +X path
    world.addBox(new THREE.Box3(
      new THREE.Vector3(-0.5, 0, 0.3),
      new THREE.Vector3(0.5, 3, 2),
    ))
    const result = world.sweep(origin, radius, new THREE.Vector3(0.1, 0, 1))
    expect(result.x).toBeCloseTo(0.1)
    expect(result.z).toBe(0)
  })
})

describe('CollisionWorld — custom sweep volume', () => {
  it('lets a low mover slide over the floor while still hitting furniture', () => {
    const world = new CollisionWorld()
    world.addBox(new THREE.Box3(
      new THREE.Vector3(-4, -0.5, -4),
      new THREE.Vector3(4, 0, 4),
    ))
    world.addBox(new THREE.Box3(
      new THREE.Vector3(-0.5, 0, 0.3),
      new THREE.Vector3(0.5, 0.6, 1.2),
    ))

    const result = world.sweep(
      new THREE.Vector3(0, 0.22, 0),
      0.14,
      new THREE.Vector3(0, 0, 0.5),
      { bottomOffset: 0.22, height: 0.32 }
    )

    expect(result.x).toBeCloseTo(0)
    expect(result.z).toBe(0)
  })

  it('keeps a cat-sized lane open between couch and coffee table', () => {
    const world = new CollisionWorld()
    world.addBox(new THREE.Box3(
      new THREE.Vector3(-1.35, 0, -2.9),
      new THREE.Vector3(1.35, 1.0, -1.85),
    ))
    world.addBox(new THREE.Box3(
      new THREE.Vector3(-0.55, 0, -1.4),
      new THREE.Vector3(0.55, 0.5, -0.8),
    ))

    const result = world.sweep(
      new THREE.Vector3(0.8, 0.22, -1.625),
      0.14,
      new THREE.Vector3(-0.25, 0, 0),
      { bottomOffset: 0.22, height: 0.32 }
    )

    expect(result.x).toBeCloseTo(-0.25)
  })
})
