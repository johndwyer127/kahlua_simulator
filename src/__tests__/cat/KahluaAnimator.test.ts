import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { KahluaAnimator } from '../../cat/KahluaAnimator'
import { buildKahlua, KahluaNodes } from '../../cat/KahluaGeometry'

function makeAnimator(): { animator: KahluaAnimator; nodes: KahluaNodes } {
  const nodes = buildKahlua()
  const animator = new KahluaAnimator(nodes)
  return { animator, nodes }
}

afterEach(() => { vi.restoreAllMocks() })

describe('KahluaAnimator — breathing', () => {
  it('sets body.scale.y to a value near 0.10 after one frame', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.016, 'idle_stand')
    expect(nodes.body.scale.y).toBeGreaterThanOrEqual(0.0985)
    expect(nodes.body.scale.y).toBeLessThanOrEqual(0.1015)
  })

  it('sets body.scale.x to a value near 0.075 after one frame', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.016, 'idle_stand')
    expect(nodes.body.scale.x).toBeGreaterThanOrEqual(0.0744)
    expect(nodes.body.scale.x).toBeLessThanOrEqual(0.0756)
  })

  it('sets bodyGroup.position.y to a value near 0.22 after one frame', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.016, 'idle_stand')
    expect(nodes.bodyGroup.position.y).toBeGreaterThanOrEqual(0.217)
    expect(nodes.bodyGroup.position.y).toBeLessThanOrEqual(0.223)
  })
})

describe('KahluaAnimator — head idle', () => {
  it('sets headGroup.position.y near 0.365', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.016, 'idle_stand')
    expect(nodes.headGroup.position.y).toBeCloseTo(0.365, 1)
  })

  it('sets headGroup.rotation.z to a finite number', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.016, 'idle_stand')
    expect(Number.isFinite(nodes.headGroup.rotation.z)).toBe(true)
  })
})

describe('KahluaAnimator — ear twitches', () => {
  it('sets earLeft.rotation.z within [-0.08, 0.08]', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.016, 'idle_stand')
    expect(nodes.earLeft.rotation.z).toBeGreaterThanOrEqual(-0.08)
    expect(nodes.earLeft.rotation.z).toBeLessThanOrEqual(0.08)
  })

  it('earLeft and earRight have different rotation.z (different phase offsets)', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(1.0, 'idle_stand')
    expect(nodes.earLeft.rotation.z).not.toBeCloseTo(nodes.earRight.rotation.z, 5)
  })
})

describe('KahluaAnimator — tail idle', () => {
  it('sets tailBase.rotation.z within [-0.3, 0.3] when idle', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.016, 'idle_stand')
    expect(nodes.tailBase.rotation.z).toBeGreaterThanOrEqual(-0.3)
    expect(nodes.tailBase.rotation.z).toBeLessThanOrEqual(0.3)
  })

  it('sets tailMid.rotation.z within [-0.4, 0.4] when idle', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.016, 'idle_stand')
    expect(nodes.tailMid.rotation.z).toBeGreaterThanOrEqual(-0.4)
    expect(nodes.tailMid.rotation.z).toBeLessThanOrEqual(0.4)
  })

  it('sets tailTip.rotation.z within [-0.5, 0.5] when idle', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.016, 'idle_stand')
    expect(nodes.tailTip.rotation.z).toBeGreaterThanOrEqual(-0.5)
    expect(nodes.tailTip.rotation.z).toBeLessThanOrEqual(0.5)
  })
})

describe('KahluaAnimator — walk cycle', () => {
  it('sets legGroupFL.rotation.x to a nonzero value when walking', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.5, 'walking', 0.6)
    expect(Math.abs(nodes.legGroupFL.rotation.x)).toBeGreaterThan(0.01)
  })

  it('FL and FR legs swing in opposite directions (anti-phase)', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.5, 'walking', 0.6)
    // FR uses sin(t * freq + PI) — opposite sign to FL
    expect(Math.sign(nodes.legGroupFL.rotation.x)).not.toBe(Math.sign(nodes.legGroupFR.rotation.x))
  })

  it('BR leg has the same phase as FL (same sin term, different amplitude)', () => {
    const { animator, nodes } = makeAnimator()
    animator.update(0.5, 'walking', 0.6)
    // FL: sin(t*freq)*0.45, BR: sin(t*freq)*0.40 — same sign
    expect(Math.sign(nodes.legGroupFL.rotation.x)).toBe(Math.sign(nodes.legGroupBR.rotation.x))
  })

  it('uses a larger leg amplitude while walking_zoom', () => {
    const walking = makeAnimator()
    const zoom = makeAnimator()
    walking.animator.update(0.5, 'walking', 0.6)
    zoom.animator.update(0.5, 'walking_zoom', 1.8)
    expect(Math.abs(zoom.nodes.legGroupFL.rotation.x)).toBeGreaterThan(Math.abs(walking.nodes.legGroupFL.rotation.x))
  })
})

describe('KahluaAnimator — legs return to rest', () => {
  it('lerps leg rotations back toward 0 when not walking', () => {
    const { animator, nodes } = makeAnimator()
    // First get legs into a walking position
    animator.update(0.5, 'walking', 0.6)
    const flAfterWalk = nodes.legGroupFL.rotation.x
    // Now idle for 1 second in small steps so the lerp converges properly
    for (let i = 0; i < 60; i++) animator.update(0.016, 'idle_stand')
    expect(Math.abs(nodes.legGroupFL.rotation.x)).toBeLessThan(Math.abs(flAfterWalk))
  })
})

describe('KahluaAnimator — sit lerp', () => {
  it('lowers root.position.y when sustained idle_sit', () => {
    const { animator, nodes } = makeAnimator()
    // Simulate ~2 seconds of sitting in small steps so lerp converges
    for (let i = 0; i < 120; i++) animator.update(0.016, 'idle_sit')
    expect(nodes.root.position.y).toBeLessThan(0.15)
  })

  it('raises headGroup.position.y above 0.365 when sitting', () => {
    const { animator, nodes } = makeAnimator()
    for (let i = 0; i < 120; i++) animator.update(0.016, 'idle_sit')
    expect(nodes.headGroup.position.y).toBeGreaterThan(0.365)
  })

  it('tucks front legs to negative rotation.x when sitting', () => {
    const { animator, nodes } = makeAnimator()
    for (let i = 0; i < 120; i++) animator.update(0.016, 'idle_sit')
    expect(nodes.legGroupFL.rotation.x).toBeLessThan(0)
  })
})

describe('KahluaAnimator — richer poses', () => {
  it('loaf lowers root.position.y more deeply than sit', () => {
    const { animator, nodes } = makeAnimator()
    for (let i = 0; i < 120; i++) animator.update(0.016, 'idle_loaf')
    expect(nodes.root.position.y).toBeLessThan(0.12)
  })

  it('loaf tucks front legs more than sit', () => {
    const sit = makeAnimator()
    const loaf = makeAnimator()
    for (let i = 0; i < 120; i++) sit.animator.update(0.016, 'idle_sit')
    for (let i = 0; i < 120; i++) loaf.animator.update(0.016, 'idle_loaf')
    expect(loaf.nodes.legGroupFL.rotation.x).toBeLessThan(sit.nodes.legGroupFL.rotation.x)
  })

  it('groom raises the front-right paw and tilts the head', () => {
    const { animator, nodes } = makeAnimator()
    for (let i = 0; i < 120; i++) animator.update(0.016, 'idle_groom')
    expect(nodes.legGroupFR.rotation.x).toBeLessThan(-0.75)
    expect(nodes.headGroup.rotation.z).toBeLessThan(0)
  })

  it('stretch lengthens the body and reaches the front legs forward', () => {
    const { animator, nodes } = makeAnimator()
    for (let i = 0; i < 45; i++) animator.update(0.016, 'stretching')
    expect(nodes.body.scale.z).toBeGreaterThan(0.28)
    expect(nodes.legGroupFL.rotation.x).toBeGreaterThan(0.3)
  })

  it('kneading alternates front leg pressure while seated', () => {
    const { animator, nodes } = makeAnimator()
    let sawDifferent = false
    for (let i = 0; i < 180; i++) {
      animator.update(0.016, 'idle_knead')
      if (Math.abs(nodes.legGroupFL.rotation.x - nodes.legGroupFR.rotation.x) > 0.1) {
        sawDifferent = true
      }
    }
    expect(sawDifferent).toBe(true)
  })
})

describe('KahluaAnimator — blink', () => {
  it('eye scale drops below 1 during the blink close phase', () => {
    // Force nextBlink = 3 by mocking Math.random → 0 before construction
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const { animator, nodes } = makeAnimator()

    // Advance past nextBlink (3s) to trigger phase 1
    animator.update(3.01, 'idle_stand')
    // Advance partway through the 0.06s close phase
    animator.update(0.04, 'idle_stand')
    expect(nodes.eyeIrisLeft.scale.y).toBeLessThan(1)
    expect(nodes.eyeIrisRight.scale.y).toBeLessThan(1)
  })

  it('eye scale returns near 1 after a complete blink cycle', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const { animator, nodes } = makeAnimator()

    animator.update(3.01, 'idle_stand')  // trigger close phase
    animator.update(0.07, 'idle_stand')  // finish close phase (0.06s)
    animator.update(0.07, 'idle_stand')  // finish open phase (0.06s)
    expect(nodes.eyeIrisLeft.scale.y).toBeCloseTo(1, 1)
  })

  it('setEyeOpen clamps scale.y to at least 0.05', () => {
    // At blinkPhase=1, p=1 → setEyeOpen(0) → Math.max(0, 0.05) = 0.05
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const { animator, nodes } = makeAnimator()

    animator.update(3.01, 'idle_stand')  // trigger close phase
    animator.update(0.10, 'idle_stand')  // p >= 1 → setEyeOpen(0) called
    expect(nodes.eyeIrisLeft.scale.y).toBeGreaterThanOrEqual(0.05)
  })

  it('slow blink stays more open after 0.1s than a fast blink', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    const fast = makeAnimator()
    const slow = makeAnimator()

    fast.animator.update(3.01, 'idle_stand')
    slow.animator.update(3.01, 'idle_loaf')
    fast.animator.update(0.10, 'idle_stand')
    slow.animator.update(0.10, 'idle_loaf')

    expect(slow.nodes.eyeIrisLeft.scale.y).toBeGreaterThan(fast.nodes.eyeIrisLeft.scale.y)
  })

  it('can trigger a forced slow blink for pet reactions', () => {
    const { animator, nodes } = makeAnimator()

    animator.triggerSlowBlink()
    animator.update(0.10, 'pet_happy', 0, 'chin')

    expect(nodes.eyeIrisLeft.scale.y).toBeLessThan(1)
  })
})

describe('KahluaAnimator — pet reactions', () => {
  it('leans into a chin pet', () => {
    const { animator, nodes } = makeAnimator()

    for (let i = 0; i < 45; i++) animator.update(0.016, 'pet_happy', 0, 'chin')

    expect(nodes.headGroup.rotation.x).toBeLessThan(-0.05)
    expect(nodes.neckGroup.rotation.x).toBeGreaterThan(0.05)
  })

  it('raises a paw for a swipe reaction', () => {
    const { animator, nodes } = makeAnimator()

    for (let i = 0; i < 12; i++) animator.update(0.016, 'pet_swipe')

    expect(nodes.legGroupFR.rotation.x).toBeLessThan(-0.4)
    expect(nodes.legGroupFR.rotation.z).toBeLessThan(-0.1)
  })
})
