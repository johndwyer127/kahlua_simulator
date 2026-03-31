import * as THREE from 'three'

export function createBox(
  w: number, h: number, d: number,
  color: number,
  options: { roughness?: number; flatShading?: boolean; transparent?: boolean; opacity?: number } = {}
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d)
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.8,
    flatShading: options.flatShading ?? false,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
  })
  return new THREE.Mesh(geo, mat)
}

export function createSphere(
  radius: number,
  color: number,
  wSeg: number,
  hSeg: number,
  options: { roughness?: number; flatShading?: boolean } = {}
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(radius, wSeg, hSeg)
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: options.roughness ?? 0.8,
    flatShading: options.flatShading ?? true,
  })
  return new THREE.Mesh(geo, mat)
}
