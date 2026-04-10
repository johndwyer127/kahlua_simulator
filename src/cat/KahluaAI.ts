import * as THREE from 'three'
import {
  CAT_COLLISION_CENTER_Y,
  CAT_COLLISION_HEIGHT,
  CAT_COLLISION_RADIUS,
  CAT_PET_COOLDOWN,
  CAT_PET_HAPPY_DURATION,
  CAT_PET_SWIPE_DURATION,
  CAT_STRETCH_DURATION,
  CAT_WAYPOINTS,
  CAT_WALK_SPEED,
  CAT_ZOOM_SPEED,
} from '../constants'
import { CollisionWorld } from '../collision/CollisionWorld'
import { randomRange, lerpAngle } from '../utils/MathUtils'
import { AnimState } from './KahluaAnimator'
import { TouchZone } from './KahluaInteraction'

type CatState =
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

export type PetReaction = 'happy' | 'swipe'

export class KahluaAI {
  state: CatState = 'idle_stand'
  position: THREE.Vector3
  facingAngle = 0
  currentSpeed = 0
  activeTouchZone: TouchZone | null = null

  private timer = 0
  private stateTimeout = randomRange(3, 8)
  private targetWaypoint: THREE.Vector3 | null = null
  private waypointIdx = 0
  private kneadCheckDone = false
  private petCooldown = 0
  private affection = 0
  private collision: CollisionWorld | null

  constructor(startX = 0, startZ = 0, collision: CollisionWorld | null = null) {
    this.position = new THREE.Vector3(startX, 0, startZ)
    this.collision = collision
    this.waypointIdx = Math.floor(Math.random() * CAT_WAYPOINTS.length)
  }

  update(dt: number): AnimState {
    this.timer += dt
    this.petCooldown = Math.max(this.petCooldown - dt, 0)

    switch (this.state) {
      case 'idle_stand':
        this.currentSpeed = 0
        if (this.timer >= this.stateTimeout) {
          const roll = Math.random()
          if (roll < 0.22) {
            this.transition('idle_sit', randomRange(5, 20))
          } else if (roll < 0.32) {
            this.transition('idle_loaf', randomRange(8, 25))
          } else if (roll < 0.42) {
            this.transition('idle_groom', randomRange(4, 10))
          } else {
            this.pickNextWaypoint()
            const zoomRoll = Math.random()
            this.transition(zoomRoll < 0.05 ? 'walking_zoom' : 'walking', zoomRoll < 0.05 ? 12 : 30)
          }
        }
        break

      case 'idle_sit':
        this.currentSpeed = 0
        if (!this.kneadCheckDone && this.timer >= 2.0) {
          this.kneadCheckDone = true
          if (Math.random() < 0.15) {
            this.transition('idle_knead', randomRange(4, 10))
            break
          }
        }
        if (this.timer >= this.stateTimeout) {
          this.transition('stretching', CAT_STRETCH_DURATION + 0.1)
        }
        break

      case 'idle_loaf':
        this.currentSpeed = 0
        if (this.timer >= this.stateTimeout) {
          this.transition('stretching', CAT_STRETCH_DURATION + 0.1)
        }
        break

      case 'idle_groom':
        this.currentSpeed = 0
        if (this.timer >= this.stateTimeout) {
          this.transition('idle_stand', randomRange(2, 5))
        }
        break

      case 'idle_knead':
        this.currentSpeed = 0
        if (this.timer >= this.stateTimeout) {
          this.transition('idle_sit', randomRange(5, 15))
        }
        break

      case 'stretching':
        this.currentSpeed = 0
        if (this.timer >= this.stateTimeout) {
          this.transition('idle_stand', randomRange(2, 5))
        }
        break

      case 'walking':
      case 'walking_zoom':
        if (this.targetWaypoint) {
          const toTarget = this.targetWaypoint.clone().sub(this.position)
          toTarget.y = 0
          const dist = toTarget.length()
          const speed = this.state === 'walking_zoom' ? CAT_ZOOM_SPEED : CAT_WALK_SPEED
          const turnRate = this.state === 'walking_zoom' ? 8.0 : 4.0

          if (dist < 0.15) {
            // Arrived
            this.transition('idle_stand', randomRange(3, 10))
            this.currentSpeed = 0
          } else {
            // Move toward waypoint
            const dir = toTarget.normalize()
            const move = Math.min(speed * dt, dist)
            const delta = dir.multiplyScalar(move)
            const safeDelta = this.collision
              ? this.collision.sweep(
                  new THREE.Vector3(this.position.x, CAT_COLLISION_CENTER_Y, this.position.z),
                  CAT_COLLISION_RADIUS,
                  delta,
                  {
                    bottomOffset: CAT_COLLISION_CENTER_Y,
                    height: CAT_COLLISION_HEIGHT,
                  }
                )
              : delta
            this.position.add(safeDelta)
            this.currentSpeed = safeDelta.lengthSq() > 1e-6 ? speed : 0

            // Smooth rotation to face direction of travel
            const targetAngle = Math.atan2(dir.x, dir.z)
            this.facingAngle = lerpAngle(this.facingAngle, targetAngle, turnRate * dt)
          }
        } else {
          this.transition('idle_stand', randomRange(3, 8))
        }

        // Safety timeout
        if (this.timer >= this.stateTimeout) {
          this.transition('idle_stand', randomRange(3, 8))
        }
        break

      case 'pet_happy':
      case 'pet_swipe':
        this.currentSpeed = 0
        if (this.timer >= this.stateTimeout) {
          this.transition('idle_stand', randomRange(2, 5))
        }
        break
    }

    return this.state as AnimState
  }

  tryPet(zone: TouchZone): PetReaction | null {
    if (this.petCooldown > 0) return null

    this.activeTouchZone = zone
    this.targetWaypoint = null
    this.currentSpeed = 0
    this.petCooldown = CAT_PET_COOLDOWN

    if (zone === 'belly' && Math.random() < 0.35) {
      this.affection = Math.max(this.affection - 1, 0)
      this.transition('pet_swipe', CAT_PET_SWIPE_DURATION)
      return 'swipe'
    }

    this.affection = Math.min(this.affection + this.getAffectionGain(zone), 100)
    this.transition('pet_happy', CAT_PET_HAPPY_DURATION)
    return 'happy'
  }

  getAffection(): number {
    return this.affection
  }

  private transition(next: CatState, timeout: number): void {
    this.state = next
    this.timer = 0
    this.stateTimeout = timeout
    this.kneadCheckDone = false
    if (next !== 'pet_happy' && next !== 'pet_swipe') this.activeTouchZone = null
  }

  private pickNextWaypoint(): void {
    // Pick a different waypoint from the current one
    let idx
    do {
      idx = Math.floor(Math.random() * CAT_WAYPOINTS.length)
    } while (idx === this.waypointIdx && CAT_WAYPOINTS.length > 1)
    this.waypointIdx = idx
    const [x, z] = CAT_WAYPOINTS[idx]
    this.targetWaypoint = new THREE.Vector3(x, 0, z)
  }

  private getAffectionGain(zone: TouchZone): number {
    if (zone === 'chin') return 5
    if (zone === 'head') return 4
    return 2
  }
}
