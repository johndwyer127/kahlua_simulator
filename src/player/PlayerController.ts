import * as THREE from 'three'
import { PLAYER_EYE_HEIGHT, PLAYER_CROUCH_HEIGHT, PLAYER_RADIUS, PLAYER_SPEED, MOUSE_SENSITIVITY } from '../constants'
import { CollisionWorld } from '../collision/CollisionWorld'
import { clamp, lerp } from '../utils/MathUtils'

export class PlayerController {
  readonly camera: THREE.PerspectiveCamera
  private collision: CollisionWorld

  private yaw = 0
  private pitch = 0
  private locked = false
  private crouching = false
  private currentEyeHeight = PLAYER_EYE_HEIGHT

  private keys: Record<string, boolean> = {}

  constructor(
    camera: THREE.PerspectiveCamera,
    collision: CollisionWorld,
    domElement: HTMLCanvasElement
  ) {
    this.camera = camera
    this.collision = collision

    // Start in center of room, facing south (toward TV)
    this.camera.position.set(0, PLAYER_EYE_HEIGHT, 1.0)
    this.yaw = Math.PI  // face south
    this.camera.rotation.order = 'YXZ'

    this.setupPointerLock(domElement)
    this.setupKeys()
  }

  private setupPointerLock(el: HTMLCanvasElement): void {
    el.addEventListener('click', () => el.requestPointerLock())

    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === el
      if (this.locked) {
        document.body.classList.add('locked')
      } else {
        document.body.classList.remove('locked')
        this.keys = {}
      }
    })

    document.addEventListener('mousemove', (e) => this.onMouseMove(e))
  }

  private setupKeys(): void {
    document.addEventListener('keydown', (e) => {
      if (this.isTypingIntoInput(e.target)) return
      this.keys[e.code] = true
      if (e.code === 'KeyC') this.crouching = !this.crouching
    })
    document.addEventListener('keyup', (e) => {
      if (this.isTypingIntoInput(e.target)) return
      this.keys[e.code] = false
    })
  }

  private onMouseMove(e: MouseEvent): void {
    if (!this.locked) return
    this.yaw   -= e.movementX * MOUSE_SENSITIVITY
    this.pitch -= e.movementY * MOUSE_SENSITIVITY
    this.pitch  = clamp(this.pitch, -Math.PI / 2.5, Math.PI / 2.5)
    this.camera.rotation.y = this.yaw
    this.camera.rotation.x = this.pitch
  }

  update(dt: number): void {
    if (!this.locked) return

    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw))
    const right   = new THREE.Vector3( Math.cos(this.yaw), 0, -Math.sin(this.yaw))

    const wish = new THREE.Vector3()
    if (this.keys['KeyW'] || this.keys['ArrowUp'])    wish.add(forward)
    if (this.keys['KeyS'] || this.keys['ArrowDown'])  wish.sub(forward)
    if (this.keys['KeyD'] || this.keys['ArrowRight']) wish.add(right)
    if (this.keys['KeyA'] || this.keys['ArrowLeft'])  wish.sub(right)

    if (wish.lengthSq() > 0) {
      wish.normalize().multiplyScalar(PLAYER_SPEED * dt)
      const safe = this.collision.sweep(this.camera.position, PLAYER_RADIUS, wish)
      this.camera.position.add(safe)
    }

    // Smoothly lerp eye height between standing and crouching
    const targetHeight = this.crouching ? PLAYER_CROUCH_HEIGHT : PLAYER_EYE_HEIGHT
    this.currentEyeHeight = lerp(this.currentEyeHeight, targetHeight, 8 * dt)
    this.camera.position.y = this.currentEyeHeight
  }

  get isLocked(): boolean {
    return this.locked
  }

  private isTypingIntoInput(target: EventTarget | null): boolean {
    return target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
  }
}
