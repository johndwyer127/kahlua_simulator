import * as THREE from 'three'
import {
  COLOR_COUCH, COLOR_COUCH_LEG, COLOR_COFFEE_TABLE,
  COLOR_BOOKSHELF, COLOR_TV_UNIT, COLOR_TV_SCREEN,
  COLOR_CUSHION, COLOR_RUG,
  ROOM_W, ROOM_D,
} from '../constants'
import { CollisionWorld } from '../collision/CollisionWorld'

export class Furniture {
  readonly group: THREE.Group

  constructor(collision: CollisionWorld) {
    this.group = new THREE.Group()
    this.group.add(this.buildRug())
    this.group.add(this.buildCouch(collision))
    this.group.add(this.buildCoffeeTable(collision))
    this.group.add(this.buildBookshelf(collision))
    this.group.add(this.buildTVUnit(collision))
  }

  private buildRug(): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(3.0, 2.0)
    const mat = new THREE.MeshStandardMaterial({ color: COLOR_RUG, roughness: 0.95 })
    const rug = new THREE.Mesh(geo, mat)
    rug.rotation.x = -Math.PI / 2
    rug.position.set(0, 0.005, -0.3)
    rug.receiveShadow = true
    return rug
  }

  private buildCouch(collision: CollisionWorld): THREE.Group {
    const g = new THREE.Group()
    const matBody = new THREE.MeshStandardMaterial({ color: COLOR_COUCH, roughness: 0.9 })
    const matCushion = new THREE.MeshStandardMaterial({ color: COLOR_CUSHION, roughness: 0.95 })
    const matLeg = new THREE.MeshStandardMaterial({ color: COLOR_COUCH_LEG, roughness: 0.7, metalness: 0.1 })

    // Base
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.35, 0.9), matBody)
    base.position.y = 0.175
    base.castShadow = true
    base.receiveShadow = true
    g.add(base)

    // Back
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.15), matBody)
    back.position.set(0, 0.65, -0.375)
    back.castShadow = true
    g.add(back)

    // Cushions (3)
    for (let i = -1; i <= 1; i++) {
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.15, 0.75), matCushion)
      cushion.position.set(i * 0.76, 0.425, 0.05)
      cushion.castShadow = true
      g.add(cushion)
    }

    // Armrests
    for (const side of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.5, 0.9), matBody)
      arm.position.set(side * 1.275, 0.25, 0)
      arm.castShadow = true
      g.add(arm)
    }

    // Legs (4)
    for (const [lx, lz] of [[-1.05, -0.35], [1.05, -0.35], [-1.05, 0.35], [1.05, 0.35]]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.12, 6), matLeg)
      leg.position.set(lx, 0.06, lz)
      g.add(leg)
    }

    // Position: north wall, facing south
    g.position.set(0, 0, -ROOM_D / 2 + 0.7)

    collision.addBox(new THREE.Box3(
      new THREE.Vector3(-1.35, 0, -ROOM_D / 2 + 0.1),
      new THREE.Vector3( 1.35, 1.0, -ROOM_D / 2 + 1.15)
    ))
    return g
  }

  private buildCoffeeTable(collision: CollisionWorld): THREE.Group {
    const g = new THREE.Group()
    const matTop = new THREE.MeshStandardMaterial({ color: COLOR_COFFEE_TABLE, roughness: 0.5, metalness: 0.05 })
    const matLeg = new THREE.MeshStandardMaterial({ color: COLOR_COFFEE_TABLE, roughness: 0.4, metalness: 0.1 })

    // Top
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 0.6), matTop)
    top.position.y = 0.42
    top.castShadow = true
    top.receiveShadow = true
    g.add(top)

    // Shelf
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.5), matTop)
    shelf.position.y = 0.18
    shelf.receiveShadow = true
    g.add(shelf)

    // Legs
    for (const [lx, lz] of [[-0.48, -0.25], [0.48, -0.25], [-0.48, 0.25], [0.48, 0.25]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.05), matLeg)
      leg.position.set(lx, 0.21, lz)
      leg.castShadow = true
      g.add(leg)
    }

    g.position.set(0, 0, -ROOM_D / 2 + 1.9)

    collision.addBox(new THREE.Box3(
      new THREE.Vector3(-0.55, 0, -ROOM_D / 2 + 1.6),
      new THREE.Vector3( 0.55, 0.5, -ROOM_D / 2 + 2.2)
    ))
    return g
  }

  private buildBookshelf(collision: CollisionWorld): THREE.Group {
    const g = new THREE.Group()
    const mat = new THREE.MeshStandardMaterial({ color: COLOR_BOOKSHELF, roughness: 0.85 })
    const matBook = new THREE.MeshStandardMaterial({ color: 0x8B4513, roughness: 0.9, flatShading: true })

    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.8, 0.35), mat)
    body.position.y = 0.9
    body.castShadow = true
    body.receiveShadow = true
    g.add(body)

    // Shelves (visible edges)
    for (let i = 0; i < 4; i++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.33), mat)
      shelf.position.set(0, 0.3 + i * 0.42, 0)
      g.add(shelf)
    }

    // Books (decorative)
    const bookColors = [0x8B4513, 0x4B6B8A, 0x6B8A4B, 0x8A4B6B, 0xA07040, 0x506080]
    for (let shelf = 0; shelf < 3; shelf++) {
      let zOffset = -0.38
      for (let b = 0; b < 6 && zOffset < 0.35; b++) {
        const bw = 0.04 + Math.random() * 0.04
        const bh = 0.22 + Math.random() * 0.08
        const book = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.28), matBook)
        ;(book.material as THREE.MeshStandardMaterial).color.setHex(bookColors[b % bookColors.length])
        book.position.set(zOffset + bw / 2, 0.35 + shelf * 0.42 + bh / 2, 0.02)
        zOffset += bw + 0.005
        g.add(book)
      }
    }

    // East wall, north corner
    g.position.set(ROOM_W / 2 - 0.45, 0, -ROOM_D / 2 + 0.45)

    collision.addBox(new THREE.Box3(
      new THREE.Vector3(ROOM_W / 2 - 0.9, 0, -ROOM_D / 2 + 0.1),
      new THREE.Vector3(ROOM_W / 2 - 0.0, 1.8, -ROOM_D / 2 + 0.8)
    ))
    return g
  }

  private buildTVUnit(collision: CollisionWorld): THREE.Group {
    const g = new THREE.Group()
    const matUnit = new THREE.MeshStandardMaterial({ color: COLOR_TV_UNIT, roughness: 0.6, metalness: 0.1 })
    const matScreen = new THREE.MeshStandardMaterial({
      color: COLOR_TV_SCREEN,
      roughness: 0.05,
      metalness: 0.3,
      emissive: 0x101018,
      emissiveIntensity: 0.3,
    })

    // Stand body
    const stand = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.45), matUnit)
    stand.position.y = 0.25
    stand.castShadow = true
    stand.receiveShadow = true
    g.add(stand)

    // TV screen
    const tv = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.82, 0.06), matScreen)
    tv.position.set(0, 1.16, 0.03)
    tv.castShadow = true
    g.add(tv)

    // TV bezel
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.88, 0.04), matUnit)
    bezel.position.set(0, 1.16, 0.0)
    g.add(bezel)

    // Legs (2)
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), matUnit)
      leg.position.set(side * 0.65, 0.85, 0)
      g.add(leg)
    }

    // South wall, centered
    g.position.set(0, 0, ROOM_D / 2 - 0.4)

    collision.addBox(new THREE.Box3(
      new THREE.Vector3(-0.9, 0, ROOM_D / 2 - 0.8),
      new THREE.Vector3( 0.9, 2.0, ROOM_D / 2 - 0.0)
    ))
    return g
  }
}
