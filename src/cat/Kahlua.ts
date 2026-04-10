import * as THREE from 'three'
import { buildKahlua, KahluaNodes } from './KahluaGeometry'
import { KahluaAnimator } from './KahluaAnimator'
import { KahluaAI } from './KahluaAI'
import { CAT_WALK_SPEED, CAT_ZOOM_SPEED } from '../constants'
import { AnimState } from './KahluaAnimator'

export class Kahlua {
  readonly group: THREE.Group
  private nodes: KahluaNodes
  private animator: KahluaAnimator
  private ai: KahluaAI
  private debugState: AnimState | null = null

  constructor(scene: THREE.Scene) {
    this.nodes = buildKahlua()
    this.group = this.nodes.root
    this.group.castShadow = true

    // Start near the center-ish of the room
    this.group.position.set(0, 0.21, 0)

    this.animator = new KahluaAnimator(this.nodes)
    this.ai = new KahluaAI(0, 0)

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

    this.animator.update(dt, animState, this.ai.currentSpeed)
  }

  setDebugState(state: AnimState | null): void {
    this.debugState = state
  }

  private getDebugSpeed(state: AnimState): number {
    if (state === 'walking') return CAT_WALK_SPEED
    if (state === 'walking_zoom') return CAT_ZOOM_SPEED
    return 0
  }
}
