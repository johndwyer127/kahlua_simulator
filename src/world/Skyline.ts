import * as THREE from 'three'
import { ROOM_W, ROOM_D, SKYLINE_COLORS, COLOR_WINDOW_LIT } from '../constants'

export class Skyline {
  readonly group: THREE.Group

  constructor() {
    this.group = new THREE.Group()
    this.buildBuildings()
  }

  private buildBuildings(): void {
    // The west wall sits at x = -ROOM_W/2 = -4
    // Buildings spread outside that
    const wallX = -ROOM_W / 2

    // Far layer — many smaller buildings
    for (let i = 0; i < 28; i++) {
      const w = 2 + Math.random() * 5
      const h = 10 + Math.random() * 35
      const d = 2 + Math.random() * 4
      const x = wallX - 15 - Math.random() * 40
      const z = (Math.random() - 0.5) * (ROOM_D * 5)
      const color = SKYLINE_COLORS[Math.floor(Math.random() * SKYLINE_COLORS.length)]

      const mat = new THREE.MeshStandardMaterial({ color, roughness: 1.0 })
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
      // Anchor base at the apartment floor level (-5 stories down for high-rise)
      mesh.position.set(x - w / 2, h / 2 - 15, z)
      this.group.add(mesh)

      this.addWindowLights(mesh, w, h, d, x - w / 2, h / 2 - 15, z)
    }

    // Near layer — fewer, larger, partially visible as foreground buildings
    for (let i = 0; i < 12; i++) {
      const w = 4 + Math.random() * 8
      const h = 20 + Math.random() * 50
      const d = 3 + Math.random() * 6
      const x = wallX - 5 - Math.random() * 14
      const z = (Math.random() - 0.5) * (ROOM_D * 4)
      const color = SKYLINE_COLORS[Math.floor(Math.random() * SKYLINE_COLORS.length)]

      const mat = new THREE.MeshStandardMaterial({ color, roughness: 1.0 })
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
      mesh.position.set(x - w / 2, h / 2 - 15, z)
      this.group.add(mesh)

      this.addWindowLights(mesh, w, h, d, x - w / 2, h / 2 - 15, z)
    }
  }

  private addWindowLights(
    _building: THREE.Mesh,
    bw: number, bh: number, _bd: number,
    bx: number, by: number, bz: number
  ): void {
    const matLit = new THREE.MeshStandardMaterial({
      color: COLOR_WINDOW_LIT,
      emissive: COLOR_WINDOW_LIT,
      emissiveIntensity: 0.8,
    })
    const matDark = new THREE.MeshStandardMaterial({ color: 0x1a1a1a })

    const cols = Math.floor(bw / 0.8)
    const rows = Math.floor(bh / 1.2)

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const lit = Math.random() > 0.3
        const win = new THREE.Mesh(
          new THREE.PlaneGeometry(0.35, 0.5),
          lit ? matLit : matDark
        )
        // Place on the east face of the building (facing toward the apartment)
        win.rotation.y = Math.PI / 2
        win.position.set(
          bx + bw / 2 + 0.01,  // just in front of east face
          by - bh / 2 + 1.2 + r * 1.2,
          bz - bw / 2 + 0.5 + c * 0.8
        )
        this.group.add(win)
      }
    }
  }
}
