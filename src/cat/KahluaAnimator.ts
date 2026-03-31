import { KahluaNodes } from './KahluaGeometry'
import { lerp, randomRange } from '../utils/MathUtils'

export type AnimState = 'idle_stand' | 'idle_sit' | 'walking'

export class KahluaAnimator {
  private nodes: KahluaNodes
  private t = 0

  // Blink state
  private blinkTimer = 0
  private nextBlink = randomRange(3, 7)
  private blinkPhase = 0  // 0=open, 1=closing, 2=opening

  // Sit lerp
  private sitAmount = 0   // 0=standing, 1=sitting

  // Leg rest positions (for resetting between walks)
  private readonly legRestRot = 0

  constructor(nodes: KahluaNodes) {
    this.nodes = nodes
  }

  update(dt: number, state: AnimState, walkSpeed = 0): void {
    this.t += dt

    const { t } = this
    const n = this.nodes

    // ── Breathing (additive on top of geometry scale, not override) ────────────
    const breathe = Math.sin(t * 1.2)
    n.body.scale.y = 0.10 + breathe * 0.0015
    n.body.scale.x = 0.075 - breathe * 0.0006
    n.bodyGroup.position.y = 0.22 + breathe * 0.003

    // ── Head idle bob ──────────────────────────────────────────────────────────
    n.headGroup.position.y = 0.365 + Math.sin(t * 0.9 + 0.3) * 0.004
    n.headGroup.rotation.z = Math.sin(t * 0.7) * 0.02

    // ── Ear twitches ───────────────────────────────────────────────────────────
    n.earLeft.rotation.z  = Math.sin(t * 3.1 + 0.0) * 0.08
    n.earRight.rotation.z = Math.sin(t * 2.7 + 1.5) * 0.08

    // ── Tail ───────────────────────────────────────────────────────────────────
    if (state === 'walking') {
      // Tail held up and stiffer while walking
      n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, -0.5, dt * 4)
      n.tailBase.rotation.z = Math.sin(t * walkSpeed * 4) * 0.12
      n.tailMid.rotation.z  = Math.sin(t * walkSpeed * 4 + 0.5) * 0.2
    } else {
      // Relaxed looping sway
      n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, 0.2, dt * 2)
      n.tailBase.rotation.z = Math.sin(t * 0.8)         * 0.3
      n.tailMid.rotation.z  = Math.sin(t * 1.0 + 0.5)  * 0.4
      n.tailTip.rotation.z  = Math.sin(t * 1.2 + 1.2)  * 0.5
    }

    // ── Blink ──────────────────────────────────────────────────────────────────
    this.updateBlink(dt)

    // ── Sit amount lerp ────────────────────────────────────────────────────────
    const targetSit = state === 'idle_sit' ? 1 : 0
    this.sitAmount = lerp(this.sitAmount, targetSit, dt * 2.5)
    this.applySit(this.sitAmount)

    // ── Walk cycle ─────────────────────────────────────────────────────────────
    if (state === 'walking' && walkSpeed > 0.01) {
      const freq = walkSpeed * 10
      n.legGroupFL.rotation.x = Math.sin(t * freq)          * 0.45
      n.legGroupBR.rotation.x = Math.sin(t * freq)          * 0.40
      n.legGroupFR.rotation.x = Math.sin(t * freq + Math.PI) * 0.45
      n.legGroupBL.rotation.x = Math.sin(t * freq + Math.PI) * 0.40

      // Subtle body bob
      n.bodyGroup.position.y += Math.sin(t * freq * 2) * 0.004
    } else if (state !== 'idle_sit') {
      // Gently return legs to rest
      n.legGroupFL.rotation.x = lerp(n.legGroupFL.rotation.x, this.legRestRot, dt * 3)
      n.legGroupFR.rotation.x = lerp(n.legGroupFR.rotation.x, this.legRestRot, dt * 3)
      n.legGroupBL.rotation.x = lerp(n.legGroupBL.rotation.x, this.legRestRot, dt * 3)
      n.legGroupBR.rotation.x = lerp(n.legGroupBR.rotation.x, this.legRestRot, dt * 3)
    }
  }

  private applySit(amount: number): void {
    const n = this.nodes
    // Lower the whole cat, tuck legs
    n.root.position.y = lerp(0, -0.08, amount)

    const tuck = amount * 0.5
    n.legGroupFL.rotation.x = lerp(n.legGroupFL.rotation.x, -tuck, 0.15)
    n.legGroupFR.rotation.x = lerp(n.legGroupFR.rotation.x, -tuck, 0.15)
    n.legGroupBL.rotation.x = lerp(n.legGroupBL.rotation.x,  tuck, 0.15)
    n.legGroupBR.rotation.x = lerp(n.legGroupBR.rotation.x,  tuck, 0.15)

    // Tail wraps forward a bit when sitting
    n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, amount * 0.4, 0.1)
    // Head lifts slightly
    n.headGroup.position.y = lerp(0.365, 0.385, amount)
  }

  private updateBlink(dt: number): void {
    this.blinkTimer += dt

    if (this.blinkPhase === 0 && this.blinkTimer >= this.nextBlink) {
      this.blinkPhase = 1
      this.blinkTimer = 0
    }

    const CLOSE_T = 0.06
    const OPEN_T  = 0.06

    if (this.blinkPhase === 1) {
      const p = Math.min(this.blinkTimer / CLOSE_T, 1)
      this.setEyeOpen(1 - p)
      if (p >= 1) { this.blinkPhase = 2; this.blinkTimer = 0 }
    } else if (this.blinkPhase === 2) {
      const p = Math.min(this.blinkTimer / OPEN_T, 1)
      this.setEyeOpen(p)
      if (p >= 1) {
        this.blinkPhase = 0
        this.blinkTimer = 0
        this.nextBlink = randomRange(3, 8)
      }
    }
  }

  private setEyeOpen(amount: number): void {
    const s = Math.max(amount, 0.05)
    this.nodes.eyeIrisLeft.scale.y  = s
    this.nodes.eyeIrisRight.scale.y = s
  }
}
