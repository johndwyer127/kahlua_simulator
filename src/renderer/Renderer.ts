import * as THREE from 'three'

export class Renderer {
  readonly renderer: THREE.WebGLRenderer

  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    this.renderer.setSize(window.innerWidth, window.innerHeight)
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 0.9
    document.body.appendChild(this.renderer.domElement)
  }

  resize(w: number, h: number): void {
    this.renderer.setSize(w, h)
  }

  render(scene: THREE.Scene, camera: THREE.Camera): void {
    this.renderer.render(scene, camera)
  }

  get domElement(): HTMLCanvasElement {
    return this.renderer.domElement
  }
}
