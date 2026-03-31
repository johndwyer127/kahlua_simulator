import * as THREE from 'three'
import { CAT_WAYPOINTS, CAT_WALK_SPEED } from '../constants'
import { randomRange, lerpAngle } from '../utils/MathUtils'
import { AnimState } from './KahluaAnimator'

type CatState = 'idle_stand' | 'idle_sit' | 'walking'

export class KahluaAI {
  state: CatState = 'idle_stand'
  position: THREE.Vector3
  facingAngle = 0
  currentSpeed = 0

  private timer = 0
  private stateTimeout = randomRange(3, 8)
  private targetWaypoint: THREE.Vector3 | null = null
  private waypointIdx = 0

  constructor(startX = 0, startZ = 0) {
    this.position = new THREE.Vector3(startX, 0, startZ)
    this.waypointIdx = Math.floor(Math.random() * CAT_WAYPOINTS.length)
  }

  update(dt: number): AnimState {
    this.timer += dt

    switch (this.state) {
      case 'idle_stand':
        this.currentSpeed = 0
        if (this.timer >= this.stateTimeout) {
          const roll = Math.random()
          if (roll < 0.30) {
            this.transition('idle_sit', randomRange(5, 20))
          } else {
            this.pickNextWaypoint()
            this.transition('walking', 30)  // generous timeout
          }
        }
        break

      case 'idle_sit':
        this.currentSpeed = 0
        if (this.timer >= this.stateTimeout) {
          this.transition('idle_stand', randomRange(2, 5))
        }
        break

      case 'walking':
        if (this.targetWaypoint) {
          const toTarget = this.targetWaypoint.clone().sub(this.position)
          toTarget.y = 0
          const dist = toTarget.length()

          if (dist < 0.15) {
            // Arrived
            this.transition('idle_stand', randomRange(3, 10))
            this.currentSpeed = 0
          } else {
            // Move toward waypoint
            const dir = toTarget.normalize()
            const move = Math.min(CAT_WALK_SPEED * dt, dist)
            this.position.addScaledVector(dir, move)
            this.currentSpeed = CAT_WALK_SPEED

            // Smooth rotation to face direction of travel
            const targetAngle = Math.atan2(dir.x, dir.z)
            this.facingAngle = lerpAngle(this.facingAngle, targetAngle, 4.0 * dt)
          }
        } else {
          this.transition('idle_stand', randomRange(3, 8))
        }

        // Safety timeout
        if (this.timer >= this.stateTimeout) {
          this.transition('idle_stand', randomRange(3, 8))
        }
        break
    }

    return this.state as AnimState
  }

  private transition(next: CatState, timeout: number): void {
    this.state = next
    this.timer = 0
    this.stateTimeout = timeout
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
}
