import { describe, it, expect } from 'vitest'
import * as THREE from 'three'
import { buildKahlua, KahluaNodes } from '../../cat/KahluaGeometry'

let nodes: KahluaNodes

// Build once — no WebGL needed, pure CPU geometry
nodes = buildKahlua()

describe('KahluaGeometry — node types', () => {
  it('root is a THREE.Group', () => {
    expect(nodes.root).toBeInstanceOf(THREE.Group)
  })

  it('bodyGroup is a THREE.Group', () => {
    expect(nodes.bodyGroup).toBeInstanceOf(THREE.Group)
  })

  it('body is a THREE.Mesh', () => {
    expect(nodes.body).toBeInstanceOf(THREE.Mesh)
  })

  it('neckGroup is a THREE.Group', () => {
    expect(nodes.neckGroup).toBeInstanceOf(THREE.Group)
  })

  it('headGroup is a THREE.Group', () => {
    expect(nodes.headGroup).toBeInstanceOf(THREE.Group)
  })

  it('earLeft is a THREE.Group', () => {
    expect(nodes.earLeft).toBeInstanceOf(THREE.Group)
  })

  it('earRight is a THREE.Group', () => {
    expect(nodes.earRight).toBeInstanceOf(THREE.Group)
  })

  it('eyeIrisLeft is a THREE.Mesh', () => {
    expect(nodes.eyeIrisLeft).toBeInstanceOf(THREE.Mesh)
  })

  it('eyeIrisRight is a THREE.Mesh', () => {
    expect(nodes.eyeIrisRight).toBeInstanceOf(THREE.Mesh)
  })

  it('tailBase is a THREE.Group', () => {
    expect(nodes.tailBase).toBeInstanceOf(THREE.Group)
  })

  it('tailMid is a THREE.Group', () => {
    expect(nodes.tailMid).toBeInstanceOf(THREE.Group)
  })

  it('tailTip is a THREE.Mesh', () => {
    expect(nodes.tailTip).toBeInstanceOf(THREE.Mesh)
  })

  it('legGroupFL is a THREE.Group', () => {
    expect(nodes.legGroupFL).toBeInstanceOf(THREE.Group)
  })

  it('legGroupFR is a THREE.Group', () => {
    expect(nodes.legGroupFR).toBeInstanceOf(THREE.Group)
  })

  it('legGroupBL is a THREE.Group', () => {
    expect(nodes.legGroupBL).toBeInstanceOf(THREE.Group)
  })

  it('legGroupBR is a THREE.Group', () => {
    expect(nodes.legGroupBR).toBeInstanceOf(THREE.Group)
  })
})

describe('KahluaGeometry — hierarchy', () => {
  it('root contains bodyGroup', () => {
    expect(nodes.root.children).toContain(nodes.bodyGroup)
  })

  it('root contains neckGroup', () => {
    expect(nodes.root.children).toContain(nodes.neckGroup)
  })

  it('root contains headGroup', () => {
    expect(nodes.root.children).toContain(nodes.headGroup)
  })

  it('root contains tailBase', () => {
    expect(nodes.root.children).toContain(nodes.tailBase)
  })

  it('root contains all four leg groups', () => {
    expect(nodes.root.children).toContain(nodes.legGroupFL)
    expect(nodes.root.children).toContain(nodes.legGroupFR)
    expect(nodes.root.children).toContain(nodes.legGroupBL)
    expect(nodes.root.children).toContain(nodes.legGroupBR)
  })

  it('bodyGroup contains body', () => {
    expect(nodes.bodyGroup.children).toContain(nodes.body)
  })

  it('tailMid is a child of tailBase', () => {
    expect(nodes.tailBase.children).toContain(nodes.tailMid)
  })

  it('tailTip is a child of tailMid', () => {
    expect(nodes.tailMid.children).toContain(nodes.tailTip)
  })
})

describe('KahluaGeometry — initial transforms', () => {
  it('root is scaled to 0.9 uniformly', () => {
    expect(nodes.root.scale.x).toBeCloseTo(0.9)
    expect(nodes.root.scale.y).toBeCloseTo(0.9)
    expect(nodes.root.scale.z).toBeCloseTo(0.9)
  })

  it('bodyGroup starts at y=0.22', () => {
    expect(nodes.bodyGroup.position.y).toBeCloseTo(0.22)
  })

  it('headGroup starts at y=0.365', () => {
    expect(nodes.headGroup.position.y).toBeCloseTo(0.365)
  })

  it('body is narrow in X and long in Z (Siamese tube shape)', () => {
    expect(nodes.body.scale.z).toBeGreaterThan(nodes.body.scale.x)
  })

  it('legGroupFL is to the left of legGroupFR (negative X)', () => {
    expect(nodes.legGroupFL.position.x).toBeLessThan(nodes.legGroupFR.position.x)
  })

  it('earLeft is to the left of earRight (negative X)', () => {
    expect(nodes.earLeft.position.x).toBeLessThan(nodes.earRight.position.x)
  })

  it('body mesh casts shadows', () => {
    expect(nodes.body.castShadow).toBe(true)
  })
})

describe('KahluaGeometry — completeness', () => {
  it('no node key is undefined', () => {
    const keys: (keyof KahluaNodes)[] = [
      'root', 'bodyGroup', 'body', 'neckGroup', 'headGroup',
      'earLeft', 'earRight', 'eyeIrisLeft', 'eyeIrisRight',
      'tailBase', 'tailMid', 'tailTip',
      'legGroupFL', 'legGroupFR', 'legGroupBL', 'legGroupBR',
    ]
    for (const key of keys) {
      expect(nodes[key], `nodes.${key} should not be undefined`).toBeDefined()
    }
  })
})
