import * as THREE from 'three'

interface SweepVolume {
  bottomOffset?: number
  height?: number
}

export class CollisionWorld {
  private boxes: THREE.Box3[] = []

  addBox(box: THREE.Box3): void {
    this.boxes.push(box.clone())
  }

  addMesh(mesh: THREE.Mesh): void {
    const box = new THREE.Box3().setFromObject(mesh)
    this.boxes.push(box)
  }

  /**
   * Simple axis-separated AABB sweep for a sphere (radius) moving by delta.
   * Resolves X and Z independently — sufficient for first-person room navigation.
   */
  sweep(
    origin: THREE.Vector3,
    radius: number,
    delta: THREE.Vector3,
    volume: SweepVolume = {}
  ): THREE.Vector3 {
    const result = delta.clone()
    const bottomOffset = volume.bottomOffset ?? 0.1
    const height = volume.height ?? 1.8

    // Player bounding box at proposed position
    const playerBox = new THREE.Box3(
      new THREE.Vector3(origin.x - radius, origin.y - bottomOffset, origin.z - radius),
      new THREE.Vector3(origin.x + radius, origin.y + height, origin.z + radius)
    )

    // Try X
    const boxX = playerBox.clone().translate(new THREE.Vector3(result.x, 0, 0))
    for (const b of this.boxes) {
      if (boxX.intersectsBox(b)) {
        result.x = 0
        break
      }
    }

    // Try Z
    const boxZ = playerBox.clone().translate(new THREE.Vector3(0, 0, result.z))
    for (const b of this.boxes) {
      if (boxZ.intersectsBox(b)) {
        result.z = 0
        break
      }
    }

    return result
  }
}
