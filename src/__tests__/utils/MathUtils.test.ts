import { describe, it, expect, vi, afterEach } from 'vitest'
import { lerp, clamp, randomRange, lerpAngle } from '../../utils/MathUtils'

describe('lerp', () => {
  it('returns a when t=0', () => {
    expect(lerp(10, 20, 0)).toBe(10)
  })

  it('returns b when t=1', () => {
    expect(lerp(10, 20, 1)).toBe(20)
  })

  it('returns midpoint when t=0.5', () => {
    expect(lerp(0, 100, 0.5)).toBe(50)
  })

  it('works with negative values', () => {
    expect(lerp(-10, 10, 0.5)).toBe(0)
  })

  it('does not clamp t beyond [0,1] — extrapolation is intentional', () => {
    expect(lerp(0, 10, 2)).toBe(20)
  })
})

describe('clamp', () => {
  it('returns value when within range', () => {
    expect(clamp(5, 0, 10)).toBe(5)
  })

  it('returns min when value is below min', () => {
    expect(clamp(-5, 0, 10)).toBe(0)
  })

  it('returns max when value is above max', () => {
    expect(clamp(15, 0, 10)).toBe(10)
  })

  it('returns min when value equals min exactly', () => {
    expect(clamp(0, 0, 10)).toBe(0)
  })

  it('returns max when value equals max exactly', () => {
    expect(clamp(10, 0, 10)).toBe(10)
  })

  it('handles equal min and max', () => {
    expect(clamp(5, 3, 3)).toBe(3)
  })
})

describe('randomRange', () => {
  afterEach(() => { vi.restoreAllMocks() })

  it('returns min when Math.random returns 0', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(randomRange(5, 15)).toBe(5)
  })

  it('returns max when Math.random returns 1', () => {
    vi.spyOn(Math, 'random').mockReturnValue(1)
    expect(randomRange(5, 15)).toBe(15)
  })

  it('returns min when min equals max', () => {
    expect(randomRange(7, 7)).toBe(7)
  })

  it('always returns a value within [min, max]', () => {
    for (let i = 0; i < 1000; i++) {
      const v = randomRange(2, 9)
      expect(v).toBeGreaterThanOrEqual(2)
      expect(v).toBeLessThanOrEqual(9)
    }
  })
})

describe('lerpAngle', () => {
  it('returns a when t=0', () => {
    expect(lerpAngle(1, 3, 0)).toBeCloseTo(1)
  })

  it('interpolates normally when angles are close', () => {
    expect(lerpAngle(0, 1, 0.5)).toBeCloseTo(0.5)
  })

  it('takes the short path crossing zero — positive to negative', () => {
    // 0.1 → -0.1, midpoint should be ~0, not ~Math.PI
    expect(lerpAngle(0.1, -0.1, 0.5)).toBeCloseTo(0, 5)
  })

  it('stays near ±PI when crossing the PI boundary', () => {
    // lerpAngle(PI - 0.1, -(PI - 0.1), 0.5): diff wraps to ±2*(PI-0.1)-2*PI ≈ -0.2
    // short path stays near PI, not jumping to 0
    const result = lerpAngle(Math.PI - 0.1, -(Math.PI - 0.1), 0.5)
    expect(Math.abs(result)).toBeGreaterThan(Math.PI / 2)
  })

  it('wraps large positive angles — takes short path', () => {
    // 7 radians ≡ 7 - 2π ≈ 0.717 rad. Short path from 0 to ~0.717 → midpoint ~0.358
    const result = lerpAngle(0, 7, 0.5)
    expect(result).toBeCloseTo(0.358, 1)
  })

  it('returns approximately b when t=1', () => {
    expect(lerpAngle(1, 2, 1)).toBeCloseTo(2)
  })
})
