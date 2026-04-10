import * as THREE from 'three'

export type TouchZone = 'head' | 'chin' | 'belly'

export interface TouchHit {
  zone: TouchZone
  distance: number
}

interface TouchZoneDef {
  zone: TouchZone
  center: THREE.Vector3
  radius: number
}

const TOUCH_ZONE_DEFS: TouchZoneDef[] = [
  { zone: 'head', center: new THREE.Vector3(0, 0.37, 0.24), radius: 0.11 },
  { zone: 'chin', center: new THREE.Vector3(0, 0.315, 0.29), radius: 0.085 },
  { zone: 'belly', center: new THREE.Vector3(0, 0.195, 0.05), radius: 0.14 },
]

const worldCenter = new THREE.Vector3()
const worldScale = new THREE.Vector3()
const testSphere = new THREE.Sphere()

export function pickTouchZoneHit(ray: THREE.Ray, worldMatrix: THREE.Matrix4): TouchHit | null {
  let closest: TouchHit | null = null

  worldScale.setFromMatrixScale(worldMatrix)
  const scale = (worldScale.x + worldScale.y + worldScale.z) / 3

  for (const def of TOUCH_ZONE_DEFS) {
    worldCenter.copy(def.center).applyMatrix4(worldMatrix)
    testSphere.center.copy(worldCenter)
    testSphere.radius = def.radius * scale

    const hitPoint = ray.intersectSphere(testSphere, new THREE.Vector3())
    if (!hitPoint) continue

    const distance = hitPoint.distanceTo(ray.origin)
    if (!closest || distance < closest.distance) {
      closest = { zone: def.zone, distance }
    }
  }

  return closest
}
