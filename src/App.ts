import * as THREE from 'three'
import { Renderer } from './renderer/Renderer'
import { World } from './world/World'
import { PlayerController } from './player/PlayerController'
import { CollisionWorld } from './collision/CollisionWorld'
import { Kahlua } from './cat/Kahlua'
import { AnimationDebugPanel } from './dev/AnimationDebugPanel'

export class App {
  private renderer: Renderer
  private world: World
  private player: PlayerController
  private collision: CollisionWorld
  private kahlua: Kahlua
  private clock: THREE.Clock
  private camera: THREE.PerspectiveCamera

  constructor() {
    this.clock = new THREE.Clock()
    this.collision = new CollisionWorld()

    this.renderer = new Renderer()

    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.05,
      200
    )
    this.camera.rotation.order = 'YXZ'

    this.world = new World(this.collision)
    this.kahlua = new Kahlua(this.world.scene)
    this.player = new PlayerController(
      this.camera,
      this.collision,
      this.renderer.domElement
    )
    new AnimationDebugPanel((state) => this.kahlua.setDebugState(state))

    window.addEventListener('resize', () => this.onResize())
  }

  start(): void {
    const tick = () => {
      requestAnimationFrame(tick)
      const dt = Math.min(this.clock.getDelta(), 0.05)
      this.tick(dt)
    }
    tick()
  }

  private tick(dt: number): void {
    this.player.update(dt)
    this.kahlua.update(dt)
    this.renderer.render(this.world.scene, this.camera)
  }

  private onResize(): void {
    const w = window.innerWidth
    const h = window.innerHeight
    this.renderer.resize(w, h)
    this.camera.aspect = w / h
    this.camera.updateProjectionMatrix()
  }
}
