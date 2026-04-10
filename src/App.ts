import * as THREE from 'three'
import { Renderer } from './renderer/Renderer'
import { World } from './world/World'
import { PlayerController } from './player/PlayerController'
import { CollisionWorld } from './collision/CollisionWorld'
import { Kahlua } from './cat/Kahlua'
import { AnimationDebugPanel } from './dev/AnimationDebugPanel'
import { CAT_PET_REACH } from './constants'
import { TouchZone } from './cat/KahluaInteraction'

export class App {
  private renderer: Renderer
  private world: World
  private player: PlayerController
  private collision: CollisionWorld
  private kahlua: Kahlua
  private clock: THREE.Clock
  private camera: THREE.PerspectiveCamera
  private raycaster: THREE.Raycaster
  private petHintEl: HTMLElement | null
  private hoveredPetZone: TouchZone | null = null

  constructor() {
    this.clock = new THREE.Clock()
    this.collision = new CollisionWorld()
    this.raycaster = new THREE.Raycaster()

    this.renderer = new Renderer()

    this.camera = new THREE.PerspectiveCamera(
      75,
      window.innerWidth / window.innerHeight,
      0.05,
      200
    )
    this.camera.rotation.order = 'YXZ'

    this.world = new World(this.collision)
    this.kahlua = new Kahlua(this.world.scene, this.collision)
    this.player = new PlayerController(
      this.camera,
      this.collision,
      this.renderer.domElement
    )
    new AnimationDebugPanel((state) => this.kahlua.setDebugState(state))
    this.petHintEl = document.getElementById('pet-hint')

    window.addEventListener('resize', () => this.onResize())
    window.addEventListener('mousedown', (event) => this.onMouseDown(event))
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
    this.updatePetInteraction()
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

  private updatePetInteraction(): void {
    if (!this.player.isLocked) {
      this.hoveredPetZone = null
      this.setPetHint(false)
      return
    }

    this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera)
    this.hoveredPetZone = this.kahlua.getPettableZone(this.raycaster.ray, CAT_PET_REACH)
    this.setPetHint(this.hoveredPetZone !== null)
  }

  private onMouseDown(event: MouseEvent): void {
    if (event.button !== 0 || !this.player.isLocked) return
    if (!this.hoveredPetZone) return
    this.kahlua.tryPet(this.hoveredPetZone)
  }

  private setPetHint(visible: boolean): void {
    if (!this.petHintEl) return
    this.petHintEl.style.display = visible ? 'block' : 'none'
  }
}
