import { KahluaNodes } from './KahluaGeometry'
import { lerp, randomRange } from '../utils/MathUtils'
import { CAT_FAST_BLINK_T, CAT_SLOW_BLINK_T, CAT_STRETCH_DURATION } from '../constants'
import { TouchZone } from './KahluaInteraction'

export type AnimState =
  | 'idle_stand'
  | 'idle_sit'
  | 'idle_loaf'
  | 'idle_groom'
  | 'idle_knead'
  | 'stretching'
  | 'walking'
  | 'walking_zoom'
  | 'pet_happy'
  | 'pet_swipe'

export class KahluaAnimator {
  private nodes: KahluaNodes
  private t = 0

  // Blink state
  private blinkTimer = 0
  private nextBlink = randomRange(3, 7)
  private blinkPhase = 0  // 0=open, 1=closing, 2=opening

  // Sit lerp
  private sitAmount = 0   // 0=standing, 1=sitting
  private loafAmount = 0
  private groomAmount = 0
  private stretchAmount = 0
  private stretchTimer = 0
  private kneadTimer = 0
  private prevState: AnimState = 'idle_stand'
  private blinkForcedSlow = false

  // Leg rest positions (for resetting between walks)
  private readonly legRestRot = 0

  constructor(nodes: KahluaNodes) {
    this.nodes = nodes
  }

  update(dt: number, state: AnimState, walkSpeed = 0, touchZone: TouchZone | null = null): void {
    this.t += dt

    if (state === 'stretching' && this.prevState !== 'stretching') this.stretchTimer = 0
    this.prevState = state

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
    if (state === 'walking' || state === 'walking_zoom') {
      // Tail held up and stiffer while walking
      n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, -0.5, dt * 4)
      n.tailBase.rotation.z = Math.sin(t * walkSpeed * 4) * 0.12
      n.tailMid.rotation.z  = Math.sin(t * walkSpeed * 4 + 0.5) * 0.2
      if (state === 'walking_zoom') {
        n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, -0.9, dt * 6)
        n.tailMid.rotation.x = lerp(n.tailMid.rotation.x, -0.4, dt * 4)
      } else {
        n.tailMid.rotation.x = lerp(n.tailMid.rotation.x, 0, dt * 4)
      }
    } else if (state === 'idle_loaf') {
      n.tailTip.rotation.z = lerp(n.tailTip.rotation.z, 0, dt * 2)
    } else {
      // Relaxed looping sway
      n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, 0.2, dt * 2)
      n.tailBase.rotation.z = Math.sin(t * 0.8)         * 0.3
      n.tailMid.rotation.z  = Math.sin(t * 1.0 + 0.5)  * 0.4
      n.tailMid.rotation.x = lerp(n.tailMid.rotation.x, 0, dt * 4)
      n.tailTip.rotation.z  = Math.sin(t * 1.2 + 1.2)  * 0.5
    }

    // ── Blink ──────────────────────────────────────────────────────────────────
    const slowBlink =
      this.blinkForcedSlow ||
      state === 'idle_sit' ||
      state === 'idle_loaf' ||
      state === 'idle_knead' ||
      state === 'pet_happy'
    this.updateBlink(dt, slowBlink)

    // ── Pose amounts ───────────────────────────────────────────────────────────
    const targetSit = state === 'idle_sit' || state === 'idle_knead' ? 1 : 0
    const targetLoaf = state === 'idle_loaf' ? 1 : 0
    const targetGroom = state === 'idle_groom' ? 1 : 0
    this.sitAmount = lerp(this.sitAmount, targetSit, dt * 2.5)
    this.loafAmount = lerp(this.loafAmount, targetLoaf, dt * 2.0)
    this.groomAmount = lerp(this.groomAmount, targetGroom, dt * 2.0)

    if (state === 'stretching') this.stretchTimer += dt
    const p = Math.min(this.stretchTimer / CAT_STRETCH_DURATION, 1)
    const stretchPeak = p < 0.5 ? p * 2 : (1 - p) * 2
    this.stretchAmount = lerp(this.stretchAmount, state === 'stretching' ? stretchPeak : 0, dt * 4)

    this.applySit(this.sitAmount * (1 - this.stretchAmount))
    this.applyLoaf(this.loafAmount)
    this.applyStretch(this.stretchAmount, dt)
    this.applyGroom(this.groomAmount, t)
    this.applyKnead(dt, state)
    this.applyPetHappy(dt, state, touchZone)
    this.applyPetSwipe(dt, state)

    // ── Walk cycle ─────────────────────────────────────────────────────────────
    if ((state === 'walking' || state === 'walking_zoom') && walkSpeed > 0.01) {
      const freq = walkSpeed * 10
      const amp = state === 'walking_zoom' ? 0.60 : 0.45
      const backAmp = state === 'walking_zoom' ? 0.55 : 0.40
      n.legGroupFL.rotation.x = Math.sin(t * freq) * amp
      n.legGroupBR.rotation.x = Math.sin(t * freq) * backAmp
      n.legGroupFR.rotation.x = Math.sin(t * freq + Math.PI) * amp
      n.legGroupBL.rotation.x = Math.sin(t * freq + Math.PI) * backAmp

      // Subtle body bob
      n.bodyGroup.position.y += Math.sin(t * freq * 2) * (state === 'walking_zoom' ? 0.008 : 0.004)
    } else if (
      state !== 'idle_sit' &&
      state !== 'idle_knead' &&
      state !== 'idle_loaf' &&
      state !== 'idle_groom' &&
      state !== 'stretching' &&
      state !== 'pet_happy' &&
      state !== 'pet_swipe'
    ) {
      // Gently return legs to rest
      n.legGroupFL.rotation.x = lerp(n.legGroupFL.rotation.x, this.legRestRot, dt * 3)
      n.legGroupFR.rotation.x = lerp(n.legGroupFR.rotation.x, this.legRestRot, dt * 3)
      n.legGroupBL.rotation.x = lerp(n.legGroupBL.rotation.x, this.legRestRot, dt * 3)
      n.legGroupBR.rotation.x = lerp(n.legGroupBR.rotation.x, this.legRestRot, dt * 3)
      n.legGroupFR.rotation.z = lerp(n.legGroupFR.rotation.z, 0, dt * 4)
    }
  }

  private readonly standY = 0.21

  private applySit(amount: number): void {
    const n = this.nodes
    // Lower the whole cat, tuck legs
    n.root.position.y = lerp(this.standY, this.standY - 0.08, amount)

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

  private applyLoaf(amount: number): void {
    if (amount <= 0.001) return

    const n = this.nodes
    n.root.position.y = lerp(this.standY, this.standY - 0.11, amount)
    n.bodyGroup.position.y = lerp(n.bodyGroup.position.y, lerp(0.22, 0.19, amount), 0.12)
    n.legGroupFL.rotation.x = lerp(0, -0.7, amount)
    n.legGroupFR.rotation.x = lerp(0, -0.7, amount)
    n.legGroupBL.rotation.x = lerp(0, 0.6, amount)
    n.legGroupBR.rotation.x = lerp(0, 0.6, amount)
    n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, amount * 0.7, 0.08)
    n.tailBase.rotation.z = Math.sin(this.t * 0.4) * 0.15 * amount
    n.tailMid.rotation.z = lerp(n.tailMid.rotation.z, amount * 0.5, 0.08)
    n.headGroup.position.y = lerp(0.365, 0.355, amount)
    n.headGroup.rotation.x = lerp(n.headGroup.rotation.x, amount * 0.08, 0.12)
  }

  private applyGroom(amount: number, t: number): void {
    if (amount <= 0.001) return

    const n = this.nodes
    let frontRightX = lerp(0, -0.9, amount)
    if (amount > 0.8) frontRightX += Math.sin(t * 3.5) * 0.15
    n.legGroupFR.rotation.x = frontRightX
    n.legGroupFR.rotation.z = lerp(0, -0.3, amount)
    n.headGroup.rotation.z = lerp(0, -0.18, amount)
    n.headGroup.rotation.x = lerp(n.headGroup.rotation.x, 0.12 * amount, 0.12)
    n.neckGroup.rotation.x = lerp(0, -0.10, amount)
  }

  private applyStretch(amount: number, dt: number): void {
    const n = this.nodes
    if (amount <= 0.001) {
      n.body.scale.z = lerp(n.body.scale.z, 0.27, dt * 3)
      n.bodyGroup.rotation.x = lerp(n.bodyGroup.rotation.x, 0, dt * 3)
      return
    }

    n.legGroupFL.rotation.x = lerp(n.legGroupFL.rotation.x, 0.9 * amount, 0.2)
    n.legGroupFR.rotation.x = lerp(n.legGroupFR.rotation.x, 0.9 * amount, 0.2)
    n.legGroupBL.rotation.x = lerp(n.legGroupBL.rotation.x, -0.6 * amount, 0.2)
    n.legGroupBR.rotation.x = lerp(n.legGroupBR.rotation.x, -0.6 * amount, 0.2)
    n.body.scale.z = lerp(n.body.scale.z, 0.27 + 0.04 * amount, amount > 0 ? 0.16 : dt * 3)
    n.bodyGroup.rotation.x = lerp(n.bodyGroup.rotation.x, -0.15 * amount, 0.14)
    n.headGroup.rotation.x = lerp(n.headGroup.rotation.x, 0.25 * amount, 0.14)
    n.headGroup.position.y = lerp(n.headGroup.position.y, lerp(0.365, 0.345, amount), 0.14)
  }

  private applyKnead(dt: number, state: AnimState): void {
    if (state !== 'idle_knead') {
      this.kneadTimer = 0
      return
    }

    this.kneadTimer += dt
    const freq = 1.8
    const pressFL = Math.max(0, Math.sin(this.kneadTimer * freq)) * 0.35
    const pressFR = Math.max(0, Math.sin(this.kneadTimer * freq + Math.PI)) * 0.35
    this.nodes.legGroupFL.rotation.x -= pressFL
    this.nodes.legGroupFR.rotation.x -= pressFR
  }

  triggerSlowBlink(): void {
    this.blinkForcedSlow = true
    this.blinkPhase = 1
    this.blinkTimer = 0
  }

  private applyPetHappy(dt: number, state: AnimState, touchZone: TouchZone | null): void {
    const n = this.nodes
    if (state !== 'pet_happy') {
      n.neckGroup.rotation.y = lerp(n.neckGroup.rotation.y, 0, dt * 5)
      return
    }

    const lean = touchZone === 'chin' ? 0.16 : touchZone === 'belly' ? 0.03 : 0.08
    const headLift = touchZone === 'chin' ? 0.02 : 0.008
    const pawTuck = touchZone === 'belly' ? -0.12 : -0.04

    n.headGroup.rotation.x = lerp(n.headGroup.rotation.x, -lean, 0.12)
    n.headGroup.rotation.z = lerp(n.headGroup.rotation.z, touchZone === 'head' ? -0.08 : 0, 0.12)
    n.neckGroup.rotation.x = lerp(n.neckGroup.rotation.x, 0.12, 0.12)
    n.neckGroup.rotation.y = lerp(n.neckGroup.rotation.y, touchZone === 'head' ? -0.12 : 0, 0.12)
    n.headGroup.position.y = lerp(n.headGroup.position.y, 0.365 + headLift, 0.12)
    n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, 0.35, 0.08)
    n.tailMid.rotation.z = lerp(n.tailMid.rotation.z, Math.sin(this.t * 3.5) * 0.18, 0.12)
    n.legGroupFL.rotation.x = lerp(n.legGroupFL.rotation.x, pawTuck, 0.12)
    n.legGroupFR.rotation.x = lerp(n.legGroupFR.rotation.x, pawTuck, 0.12)
  }

  private applyPetSwipe(dt: number, state: AnimState): void {
    const n = this.nodes
    if (state !== 'pet_swipe') {
      n.neckGroup.rotation.y = lerp(n.neckGroup.rotation.y, 0, dt * 5)
      return
    }

    const swipe = Math.sin(this.t * 18) * 0.45
    n.headGroup.rotation.x = lerp(n.headGroup.rotation.x, 0.18, 0.18)
    n.headGroup.rotation.z = lerp(n.headGroup.rotation.z, 0.16, 0.18)
    n.neckGroup.rotation.x = lerp(n.neckGroup.rotation.x, -0.10, 0.18)
    n.neckGroup.rotation.y = lerp(n.neckGroup.rotation.y, 0.2, 0.18)
    n.earLeft.rotation.z = lerp(n.earLeft.rotation.z, -0.18, 0.2)
    n.earRight.rotation.z = lerp(n.earRight.rotation.z, 0.18, 0.2)
    n.legGroupFR.rotation.x = lerp(n.legGroupFR.rotation.x, -1.0 + swipe, 0.3)
    n.legGroupFR.rotation.z = lerp(n.legGroupFR.rotation.z, -0.55, 0.25)
    n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, -0.15, 0.2)
  }

  private updateBlink(dt: number, slow: boolean): void {
    this.blinkTimer += dt

    if (this.blinkPhase === 0 && this.blinkTimer >= this.nextBlink) {
      this.blinkPhase = 1
      this.blinkTimer = 0
    }

    const CLOSE_T = slow ? CAT_SLOW_BLINK_T : CAT_FAST_BLINK_T
    const OPEN_T  = slow ? CAT_SLOW_BLINK_T : CAT_FAST_BLINK_T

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
        this.blinkForcedSlow = false
      }
    }
  }

  private setEyeOpen(amount: number): void {
    const s = Math.max(amount, 0.05)
    this.nodes.eyeIrisLeft.scale.y  = s
    this.nodes.eyeIrisRight.scale.y = s
  }
}
