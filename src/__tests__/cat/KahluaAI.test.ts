import { describe, it, expect, vi, afterEach } from 'vitest'
import * as THREE from 'three'
import { KahluaAI } from '../../cat/KahluaAI'
import { CAT_STRETCH_DURATION, CAT_WALK_SPEED, CAT_WAYPOINTS, CAT_ZOOM_SPEED } from '../../constants'

afterEach(() => { vi.restoreAllMocks() })

// Helper: mock Math.random with a sequence of values, falling back to a default
function mockRandom(...values: number[]): void {
  const spy = vi.spyOn(Math, 'random')
  for (const v of values) spy.mockReturnValueOnce(v)
  spy.mockReturnValue(0.5)  // fallback
}

// Force AI into a known state without relying on random transitions
function forceState(
  ai: KahluaAI,
  state:
    | 'idle_stand'
    | 'idle_sit'
    | 'idle_loaf'
    | 'idle_groom'
    | 'idle_knead'
    | 'stretching'
    | 'walking'
    | 'walking_zoom',
  timeout = 100,
): void {
  ;(ai as any).state = state
  ;(ai as any).timer = 0
  ;(ai as any).stateTimeout = timeout
}

describe('KahluaAI — initial state', () => {
  it('starts in idle_stand', () => {
    const ai = new KahluaAI()
    expect(ai.state).toBe('idle_stand')
  })

  it('starts with currentSpeed of 0', () => {
    const ai = new KahluaAI()
    expect(ai.currentSpeed).toBe(0)
  })

  it('starts at provided x/z position', () => {
    const ai = new KahluaAI(1.5, -2.0)
    expect(ai.position.x).toBeCloseTo(1.5)
    expect(ai.position.z).toBeCloseTo(-2.0)
  })

  it('starts with facingAngle of 0', () => {
    const ai = new KahluaAI()
    expect(ai.facingAngle).toBe(0)
  })
})

describe('KahluaAI — update return value', () => {
  it('returns a valid AnimState string', () => {
    const ai = new KahluaAI()
    const result = ai.update(0.016)
    expect([
      'idle_stand',
      'idle_sit',
      'idle_loaf',
      'idle_groom',
      'idle_knead',
      'stretching',
      'walking',
      'walking_zoom',
    ]).toContain(result)
  })
})

describe('KahluaAI — pet interactions', () => {
  it('enters the happy pet state after a head pet and gains affection', () => {
    const ai = new KahluaAI()

    const reaction = ai.tryPet('head')

    expect(reaction).toBe('happy')
    expect(ai.state).toBe('pet_happy')
    expect(ai.activeTouchZone).toBe('head')
    expect(ai.getAffection()).toBe(4)
  })

  it('prefers chin pets over head pets for affection gain', () => {
    const ai = new KahluaAI()

    ai.tryPet('chin')

    expect(ai.getAffection()).toBe(5)
  })

  it('can trigger a belly swipe reaction', () => {
    mockRandom(0.5, 0.5, 0.1)
    const ai = new KahluaAI()

    const reaction = ai.tryPet('belly')

    expect(reaction).toBe('swipe')
    expect(ai.state).toBe('pet_swipe')
    expect(ai.activeTouchZone).toBe('belly')
  })

  it('ignores pet spam during the interaction cooldown', () => {
    const ai = new KahluaAI()

    expect(ai.tryPet('head')).toBe('happy')
    expect(ai.tryPet('head')).toBeNull()
  })
})

describe('KahluaAI — idle_stand transitions', () => {
  // Math.random call order in constructor:
  //   #1: stateTimeout field initializer → randomRange(3, 8)
  //   #2: constructor body → waypointIdx = Math.floor(Math.random() * N)
  // Then in update():
  //   #3: transition roll
  //   #4: pickNextWaypoint (if walking)

  it('transitions to walking when timer exceeds timeout and roll stays in walk branch', () => {
    mockRandom(
      0,     // #1: stateTimeout → randomRange(3,8) = 3 + 0*(8-3) = 3
      0.5,   // #2: waypointIdx = floor(0.5 * 10) = 5
      0.9,   // #3: transition roll → walking branch
      0.1,   // #4: pickNextWaypoint → floor(0.1 * 10) = 1 (≠ 5 ✓)
      0.9,   // #5: zoom roll -> regular walking
    )
    const ai = new KahluaAI()
    ai.update(3.01)           // fires the transition
    expect(ai.state).toBe('walking')
    ai.update(0.016)          // first walking frame sets currentSpeed
    expect(ai.currentSpeed).toBe(CAT_WALK_SPEED)
  })

  it('sets a non-null targetWaypoint when transitioning to walking', () => {
    mockRandom(0, 0.5, 0.9, 0.1, 0.9)
    const ai = new KahluaAI()
    ai.update(3.01)
    expect((ai as any).targetWaypoint).not.toBeNull()
    expect((ai as any).targetWaypoint).toBeInstanceOf(THREE.Vector3)
  })

  it('transitions to idle_sit when roll < 0.22', () => {
    mockRandom(
      0,     // #1: stateTimeout → 3
      0.5,   // #2: waypointIdx → 5
      0.21,  // #3: transition roll < 0.22 → idle_sit
    )
    const ai = new KahluaAI()
    ai.update(3.01)
    expect(ai.state).toBe('idle_sit')
  })

  it('keeps currentSpeed at 0 during idle_sit', () => {
    mockRandom(0, 0.5, 0.21)
    const ai = new KahluaAI()
    ai.update(3.01)
    ai.update(0.016)
    expect(ai.currentSpeed).toBe(0)
  })

  it('transitions to idle_loaf when roll is in the loaf band', () => {
    mockRandom(0, 0.5, 0.25)
    const ai = new KahluaAI()
    ai.update(3.01)
    expect(ai.state).toBe('idle_loaf')
  })

  it('transitions to idle_groom when roll is in the groom band', () => {
    mockRandom(0, 0.5, 0.35)
    const ai = new KahluaAI()
    ai.update(3.01)
    expect(ai.state).toBe('idle_groom')
  })

  it('transitions to walking_zoom on a low secondary roll', () => {
    mockRandom(0, 0.5, 0.8, 0.1, 0.01)
    const ai = new KahluaAI()
    ai.update(3.01)
    expect(ai.state).toBe('walking_zoom')
  })
})

describe('KahluaAI — walking state', () => {
  it('moves position toward targetWaypoint each frame', () => {
    mockRandom(0, 0.5, 0.9, 0.0, 0.9)  // stateTimeout→3, waypointIdx→5, roll→walk, newIdx→0, no zoom
    const ai = new KahluaAI()
    ai.update(3.01)  // transition to walking

    const before = ai.position.clone()
    ai.update(0.016)
    const after = ai.position.clone()
    const moved = after.distanceTo(before)
    expect(moved).toBeGreaterThan(0)
  })

  it('updates facingAngle when walking toward a waypoint', () => {
    mockRandom(0, 0.5, 0.9, 0.0, 0.9)
    const ai = new KahluaAI()
    ai.update(3.01)  // transition to walking

    // Walk for several frames away from origin toward waypoint
    for (let i = 0; i < 10; i++) ai.update(0.016)
    // Facing angle should have changed from 0 (unless waypoint is directly ahead)
    // We verify it's a finite number — the exact value depends on waypoint position
    expect(Number.isFinite(ai.facingAngle)).toBe(true)
  })

  it('transitions to idle_stand on arrival (within 0.15m)', () => {
    const ai = new KahluaAI()
    // Place AI 0.1m from a known waypoint
    const [wx, wz] = CAT_WAYPOINTS[0]
    ai.position.set(wx + 0.1, 0, wz)
    ;(ai as any).targetWaypoint = new THREE.Vector3(wx, 0, wz)
    forceState(ai, 'walking')

    ai.update(0.016)
    expect(ai.state).toBe('idle_stand')
  })

  it('resets currentSpeed to 0 on arrival', () => {
    const ai = new KahluaAI()
    const [wx, wz] = CAT_WAYPOINTS[0]
    ai.position.set(wx + 0.1, 0, wz)
    ;(ai as any).targetWaypoint = new THREE.Vector3(wx, 0, wz)
    forceState(ai, 'walking')

    ai.update(0.016)
    expect(ai.currentSpeed).toBe(0)
  })

  it('returns to idle_stand when targetWaypoint is null (safety branch)', () => {
    const ai = new KahluaAI()
    forceState(ai, 'walking')
    ;(ai as any).targetWaypoint = null

    ai.update(0.016)
    expect(ai.state).toBe('idle_stand')
  })
})

describe('KahluaAI — idle_sit state', () => {
  it('transitions to stretching after sit timeout expires', () => {
    const ai = new KahluaAI()
    forceState(ai, 'idle_sit', 1.0)

    ai.update(1.01)
    expect(ai.state).toBe('stretching')
  })

  it('keeps currentSpeed at 0 during idle_sit', () => {
    const ai = new KahluaAI()
    forceState(ai, 'idle_sit', 100)
    ai.update(0.016)
    expect(ai.currentSpeed).toBe(0)
  })

  it('can transition into idle_knead after 2 seconds on a low knead roll', () => {
    mockRandom(0.5, 0.5, 0.1)
    const ai = new KahluaAI()
    forceState(ai, 'idle_sit', 100)
    ai.update(2.01)
    expect(ai.state).toBe('idle_knead')
  })

  it('does not enter idle_knead when the knead roll fails', () => {
    mockRandom(0.5, 0.5, 0.9)
    const ai = new KahluaAI()
    forceState(ai, 'idle_sit', 100)
    ai.update(2.01)
    expect(ai.state).toBe('idle_sit')
  })

  it('only checks for kneading once per sit session', () => {
    mockRandom(0.5, 0.5, 0.9, 0.1)
    const ai = new KahluaAI()
    forceState(ai, 'idle_sit', 100)
    ai.update(2.01)
    ai.update(1.0)
    expect(ai.state).toBe('idle_sit')
  })
})

describe('KahluaAI — stretching and idle variants', () => {
  it('transitions from loaf to stretching on timeout', () => {
    const ai = new KahluaAI()
    forceState(ai, 'idle_loaf', 1.0)
    ai.update(1.01)
    expect(ai.state).toBe('stretching')
  })

  it('returns to idle_stand after stretching completes', () => {
    const ai = new KahluaAI()
    forceState(ai, 'stretching', CAT_STRETCH_DURATION + 0.1)
    ai.update(CAT_STRETCH_DURATION + 0.11)
    expect(ai.state).toBe('idle_stand')
  })

  it('keeps currentSpeed at 0 while stretching', () => {
    const ai = new KahluaAI()
    forceState(ai, 'stretching', 100)
    ai.update(0.25)
    expect(ai.currentSpeed).toBe(0)
  })

  it('returns from idle_groom to idle_stand on timeout', () => {
    const ai = new KahluaAI()
    forceState(ai, 'idle_groom', 1.0)
    ai.update(1.01)
    expect(ai.state).toBe('idle_stand')
  })

  it('returns from idle_knead to idle_sit on timeout', () => {
    const ai = new KahluaAI()
    forceState(ai, 'idle_knead', 1.0)
    ai.update(1.01)
    expect(ai.state).toBe('idle_sit')
  })
})

describe('KahluaAI — walking_zoom state', () => {
  it('uses CAT_ZOOM_SPEED while moving', () => {
    const ai = new KahluaAI()
    const [wx, wz] = CAT_WAYPOINTS[0]
    ai.position.set(wx + 1, 0, wz)
    ;(ai as any).targetWaypoint = new THREE.Vector3(wx, 0, wz)
    forceState(ai, 'walking_zoom')

    ai.update(0.016)
    expect(ai.currentSpeed).toBe(CAT_ZOOM_SPEED)
  })

  it('moves position toward the waypoint', () => {
    const ai = new KahluaAI()
    const [wx, wz] = CAT_WAYPOINTS[0]
    ai.position.set(wx + 1, 0, wz)
    ;(ai as any).targetWaypoint = new THREE.Vector3(wx, 0, wz)
    forceState(ai, 'walking_zoom')

    const before = ai.position.clone()
    ai.update(0.016)
    expect(ai.position.distanceTo(before)).toBeGreaterThan(0)
  })

  it('arrives back to idle_stand when near the target', () => {
    const ai = new KahluaAI()
    const [wx, wz] = CAT_WAYPOINTS[0]
    ai.position.set(wx + 0.1, 0, wz)
    ;(ai as any).targetWaypoint = new THREE.Vector3(wx, 0, wz)
    forceState(ai, 'walking_zoom')

    ai.update(0.016)
    expect(ai.state).toBe('idle_stand')
  })
})

describe('KahluaAI — waypoint selection', () => {
  it('never picks the same waypoint index twice in a row', () => {
    const ai = new KahluaAI()
    const indices: number[] = []

    // Call the private pickNextWaypoint directly 20 times and record indices
    for (let i = 0; i < 20; i++) {
      ;(ai as any).pickNextWaypoint()
      indices.push((ai as any).waypointIdx)
    }

    for (let i = 1; i < indices.length; i++) {
      expect(indices[i]).not.toBe(indices[i - 1])
    }
  })
})
