import * as THREE from 'three'
import { COLOR_SKY } from '../constants'
import { Apartment } from './Apartment'
import { Furniture } from './Furniture'
import { Skyline } from './Skyline'
import { CollisionWorld } from '../collision/CollisionWorld'

export class World {
  readonly scene: THREE.Scene
  private apartment: Apartment
  private furniture: Furniture
  private skyline: Skyline

  constructor(collision: CollisionWorld) {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(COLOR_SKY)
    this.scene.fog = new THREE.Fog(COLOR_SKY, 30, 80)

    this.setupLights()

    this.apartment = new Apartment(collision)
    this.scene.add(this.apartment.group)

    this.furniture = new Furniture(collision)
    this.scene.add(this.furniture.group)

    this.skyline = new Skyline()
    this.scene.add(this.skyline.group)
  }

  private setupLights(): void {
    // Warm ambient
    const ambient = new THREE.AmbientLight(0xF0E8D8, 0.5)
    this.scene.add(ambient)

    // Sun coming from west windows (negative X direction into room)
    const sun = new THREE.DirectionalLight(0xFFF5E0, 2.0)
    sun.position.set(-6, 5, 2)
    sun.castShadow = true
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.camera.near = 0.1
    sun.shadow.camera.far = 30
    sun.shadow.camera.left = -8
    sun.shadow.camera.right = 8
    sun.shadow.camera.top = 6
    sun.shadow.camera.bottom = -6
    sun.shadow.bias = -0.001
    this.scene.add(sun)

    // Sky/ground hemisphere fill
    const hemi = new THREE.HemisphereLight(0x87CEEB, 0xC8A96E, 0.4)
    this.scene.add(hemi)
  }
}
