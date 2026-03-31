import * as THREE from 'three'
import {
  ROOM_W, ROOM_D, ROOM_H,
  COLOR_FLOOR, COLOR_WALL, COLOR_CEILING,
  COLOR_TRIM, COLOR_WINDOW_GLASS,
} from '../constants'
import { CollisionWorld } from '../collision/CollisionWorld'

const WALL_T = 0.15  // wall thickness

export class Apartment {
  readonly group: THREE.Group

  constructor(collision: CollisionWorld) {
    this.group = new THREE.Group()
    this.buildFloor(collision)
    this.buildCeiling()
    this.buildWalls(collision)
    this.buildWindowWall()
    this.buildBaseboards()
  }

  private buildFloor(collision: CollisionWorld): void {
    // Hardwood planks — subdivided for shadow reception
    const geo = new THREE.PlaneGeometry(ROOM_W, ROOM_D, 16, 12)
    const mat = new THREE.MeshStandardMaterial({ color: COLOR_FLOOR, roughness: 0.85 })
    const floor = new THREE.Mesh(geo, mat)
    floor.rotation.x = -Math.PI / 2
    floor.receiveShadow = true
    this.group.add(floor)

    // Floor collision (thin slab)
    collision.addBox(new THREE.Box3(
      new THREE.Vector3(-ROOM_W / 2, -0.5, -ROOM_D / 2),
      new THREE.Vector3( ROOM_W / 2,  0.0,  ROOM_D / 2)
    ))
  }

  private buildCeiling(): void {
    const geo = new THREE.PlaneGeometry(ROOM_W, ROOM_D)
    const mat = new THREE.MeshStandardMaterial({ color: COLOR_CEILING, roughness: 0.9 })
    const ceiling = new THREE.Mesh(geo, mat)
    ceiling.rotation.x = Math.PI / 2
    ceiling.position.y = ROOM_H
    this.group.add(ceiling)
  }

  private buildWalls(collision: CollisionWorld): void {
    const matWall = new THREE.MeshStandardMaterial({ color: COLOR_WALL, roughness: 0.9 })

    // North wall (z = -ROOM_D/2)
    const north = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, ROOM_H, WALL_T), matWall)
    north.position.set(0, ROOM_H / 2, -ROOM_D / 2)
    north.receiveShadow = true
    this.group.add(north)
    collision.addMesh(north)

    // South wall (z = +ROOM_D/2)
    const south = new THREE.Mesh(new THREE.BoxGeometry(ROOM_W, ROOM_H, WALL_T), matWall)
    south.position.set(0, ROOM_H / 2, ROOM_D / 2)
    south.receiveShadow = true
    this.group.add(south)
    collision.addMesh(south)

    // East wall (x = +ROOM_W/2)
    const east = new THREE.Mesh(new THREE.BoxGeometry(WALL_T, ROOM_H, ROOM_D), matWall)
    east.position.set(ROOM_W / 2, ROOM_H / 2, 0)
    east.receiveShadow = true
    this.group.add(east)
    collision.addMesh(east)
  }

  /**
   * West wall with 3 tall window openings.
   * Built as panel segments: top strip + bottom sill + 4 vertical columns around openings.
   */
  private buildWindowWall(): void {
    const matWall = new THREE.MeshStandardMaterial({ color: COLOR_WALL, roughness: 0.9 })
    const matGlass = new THREE.MeshStandardMaterial({
      color: COLOR_WINDOW_GLASS,
      roughness: 0.0,
      metalness: 0.1,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
    })
    const matFrame = new THREE.MeshStandardMaterial({ color: COLOR_TRIM, roughness: 0.7 })

    const wx = -ROOM_W / 2  // west wall X position
    const SILL_H = 0.3      // height of sill at bottom
    const WIN_H = ROOM_H - SILL_H - 0.2  // window opening height
    const WIN_W = 1.4       // each window width
    const COL_W = 0.35      // column between windows
    const FRAME_T = 0.06    // frame thickness

    // Top strip
    const topStrip = new THREE.Mesh(
      new THREE.BoxGeometry(WALL_T, 0.2, ROOM_D), matWall
    )
    topStrip.position.set(wx, ROOM_H - 0.1, 0)
    this.group.add(topStrip)

    // Bottom sill strip
    const sill = new THREE.Mesh(
      new THREE.BoxGeometry(WALL_T, SILL_H, ROOM_D), matWall
    )
    sill.position.set(wx, SILL_H / 2, 0)
    this.group.add(sill)

    // Leftmost column
    const col0 = new THREE.Mesh(
      new THREE.BoxGeometry(WALL_T, ROOM_H, COL_W), matWall
    )
    col0.position.set(wx, ROOM_H / 2, -ROOM_D / 2 + COL_W / 2)
    this.group.add(col0)

    // Rightmost column
    const col3 = new THREE.Mesh(
      new THREE.BoxGeometry(WALL_T, ROOM_H, COL_W), matWall
    )
    col3.position.set(wx, ROOM_H / 2, ROOM_D / 2 - COL_W / 2)
    this.group.add(col3)

    // The three window centers (z positions)
    const winSpacing = (ROOM_D - COL_W * 2) / 3
    const windowCenters = [
      -ROOM_D / 2 + COL_W + winSpacing * 0.5,
      -ROOM_D / 2 + COL_W + winSpacing * 1.5,
      -ROOM_D / 2 + COL_W + winSpacing * 2.5,
    ]

    // Middle mullions between windows
    for (let i = 0; i < 2; i++) {
      const mullion = new THREE.Mesh(
        new THREE.BoxGeometry(WALL_T, ROOM_H, COL_W * 0.5), matWall
      )
      mullion.position.set(wx, ROOM_H / 2, windowCenters[i] + winSpacing / 2)
      this.group.add(mullion)
    }

    // Glass panes + frames for each window
    for (const wz of windowCenters) {
      // Glass
      const glass = new THREE.Mesh(
        new THREE.PlaneGeometry(WIN_H, WIN_W - FRAME_T * 2),
        matGlass
      )
      glass.rotation.y = Math.PI / 2
      glass.position.set(wx + WALL_T / 2, SILL_H + WIN_H / 2, wz)
      glass.renderOrder = 1
      this.group.add(glass)

      // Frame — top
      const fTop = new THREE.Mesh(new THREE.BoxGeometry(FRAME_T, FRAME_T, WIN_W), matFrame)
      fTop.position.set(wx, SILL_H + WIN_H, wz)
      this.group.add(fTop)

      // Frame — sides
      for (const side of [-1, 1]) {
        const fSide = new THREE.Mesh(
          new THREE.BoxGeometry(FRAME_T, WIN_H, FRAME_T), matFrame
        )
        fSide.position.set(wx, SILL_H + WIN_H / 2, wz + side * (WIN_W / 2))
        this.group.add(fSide)
      }
    }

    // Collision for west wall (treat it as solid — player sees through glass anyway)
    const westWallBox = new THREE.Box3(
      new THREE.Vector3(wx - WALL_T, 0, -ROOM_D / 2),
      new THREE.Vector3(wx + WALL_T, ROOM_H, ROOM_D / 2)
    )
    // We block the full west wall for player
    const collision_west = new THREE.Mesh(
      new THREE.BoxGeometry(WALL_T * 2, ROOM_H, ROOM_D),
      new THREE.MeshStandardMaterial()
    )
    collision_west.visible = false
    collision_west.position.set(wx, ROOM_H / 2, 0)
    this.group.add(collision_west)
  }

  private buildBaseboards(): void {
    const mat = new THREE.MeshStandardMaterial({ color: COLOR_TRIM, roughness: 0.7 })
    const H = 0.1
    const T = 0.04

    const walls = [
      { pos: [0, H / 2, -ROOM_D / 2 + T / 2] as [number, number, number], size: [ROOM_W, H, T] as [number, number, number] },
      { pos: [0, H / 2,  ROOM_D / 2 - T / 2] as [number, number, number], size: [ROOM_W, H, T] as [number, number, number] },
      { pos: [ ROOM_W / 2 - T / 2, H / 2, 0] as [number, number, number], size: [T, H, ROOM_D] as [number, number, number] },
      { pos: [-ROOM_W / 2 + T / 2, H / 2, 0] as [number, number, number], size: [T, H, ROOM_D] as [number, number, number] },
    ]

    for (const w of walls) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(...w.size), mat)
      mesh.position.set(...w.pos)
      this.group.add(mesh)
    }
  }
}
