import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { pickTouchZoneHit } from '../../cat/KahluaInteraction'
import { buildKahlua } from '../../cat/KahluaGeometry'

function makeRay(origin: THREE.Vector3, target: THREE.Vector3): THREE.Ray {
  return new THREE.Ray(origin.clone(), target.clone().sub(origin).normalize())
}

describe('KahluaInteraction', () => {
  it('picks the head zone when aiming near the top of the face', () => {
    const nodes = buildKahlua()
    nodes.root.position.set(0, 0.21, 0)
    nodes.root.updateMatrixWorld(true)

    const ray = makeRay(
      new THREE.Vector3(0, 1.2, 1.5),
      new THREE.Vector3(0, 0.58, 0.26)
    )

    expect(pickTouchZoneHit(ray, nodes.root.matrixWorld)?.zone).toBe('head')
  })

  it('picks the chin zone when aiming below the muzzle', () => {
    const nodes = buildKahlua()
    nodes.root.position.set(0, 0.21, 0)
    nodes.root.updateMatrixWorld(true)

    const ray = makeRay(
      new THREE.Vector3(0, 1.0, 1.4),
      new THREE.Vector3(0, 0.47, 0.31)
    )

    expect(pickTouchZoneHit(ray, nodes.root.matrixWorld)?.zone).toBe('chin')
  })

  it('picks the belly zone when aiming lower on the body', () => {
    const nodes = buildKahlua()
    nodes.root.position.set(0, 0.21, 0)
    nodes.root.updateMatrixWorld(true)

    const ray = makeRay(
      new THREE.Vector3(0, 0.95, 1.5),
      new THREE.Vector3(0, 0.24, 0.02)
    )

    expect(pickTouchZoneHit(ray, nodes.root.matrixWorld)?.zone).toBe('belly')
  })

  it('returns null when the ray misses Kahlua', () => {
    const nodes = buildKahlua()
    nodes.root.position.set(0, 0.21, 0)
    nodes.root.updateMatrixWorld(true)

    const ray = makeRay(
      new THREE.Vector3(2.0, 1.0, 1.5),
      new THREE.Vector3(2.0, 1.0, 0)
    )

    expect(pickTouchZoneHit(ray, nodes.root.matrixWorld)).toBeNull()
  })
})
