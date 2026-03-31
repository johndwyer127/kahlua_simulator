import { describe, expect, it } from 'vitest'
import { DEBUG_ANIMATION_OPTIONS } from '../../dev/AnimationDebugPanel'

describe('AnimationDebugPanel options', () => {
  it('includes auto mode plus every supported animation state', () => {
    expect(DEBUG_ANIMATION_OPTIONS.map((option) => option.id)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8])
    expect(DEBUG_ANIMATION_OPTIONS.map((option) => option.state)).toEqual([
      null,
      'idle_stand',
      'idle_sit',
      'idle_loaf',
      'idle_groom',
      'idle_knead',
      'stretching',
      'walking',
      'walking_zoom',
    ])
  })
})
