import * as THREE from 'three'
import { buildKahlua, KahluaNodes } from './KahluaGeometry'
import { KahluaAnimator } from './KahluaAnimator'
import { KahluaAI } from './KahluaAI'
import { CAT_PET_REACH, CAT_WALK_SPEED, CAT_ZOOM_SPEED } from '../constants'
import { CollisionWorld } from '../collision/CollisionWorld'
import { AnimState } from './KahluaAnimator'
import { pickTouchZoneHit, TouchZone } from './KahluaInteraction'

export class Kahlua {
  readonly group: THREE.Group
  private nodes: KahluaNodes
  private animator: KahluaAnimator
  private ai: KahluaAI
  private debugState: AnimState | null = null

  constructor(scene: THREE.Scene, collision: CollisionWorld) {
    this.nodes = buildKahlua()
    this.group = this.nodes.root
    this.group.castShadow = true

    // Start near the center-ish of the room
    this.group.position.set(0, 0.21, 0)

    this.animator = new KahluaAnimator(this.nodes)
    this.ai = new KahluaAI(0, 0, collision)

    scene.add(this.group)
  }

  update(dt: number): void {
    if (this.debugState) {
      this.animator.update(dt, this.debugState, this.getDebugSpeed(this.debugState))
      return
    }

    const animState = this.ai.update(dt)

    // Apply AI position & facing to the Three.js group
    this.group.position.x = this.ai.position.x
    this.group.position.z = this.ai.position.z
    this.group.rotation.y = this.ai.facingAngle

    this.animator.update(dt, animState, this.ai.currentSpeed, this.ai.activeTouchZone)
  }

  setDebugState(state: AnimState | null): void {
    this.debugState = state
  }

  getPettableZone(ray: THREE.Ray, maxDistance = CAT_PET_REACH): TouchZone | null {
    this.group.updateMatrixWorld(true)
    const hit = pickTouchZoneHit(ray, this.group.matrixWorld)
    if (!hit || hit.distance > maxDistance) return null
    return hit.zone
  }

  tryPet(zone: TouchZone | null): boolean {
    if (!zone) return false

    const reaction = this.ai.tryPet(zone)
    if (!reaction) return false
    if (reaction === 'happy') this.animator.triggerSlowBlink()
    return true
  }

  private getDebugSpeed(state: AnimState): number {
    if (state === 'walking') return CAT_WALK_SPEED
    if (state === 'walking_zoom') return CAT_ZOOM_SPEED
    return 0
  }
}
