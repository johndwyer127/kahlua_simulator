import * as THREE from 'three'
import {
  CAT_BODY, CAT_POINT, CAT_EYE, CAT_PUPIL,
  CAT_NOSE, CAT_INNER_EAR, CAT_WHISKER,
} from '../constants'

export interface KahluaNodes {
  root: THREE.Group
  bodyGroup: THREE.Group
  body: THREE.Mesh
  neckGroup: THREE.Group
  headGroup: THREE.Group
  earLeft: THREE.Group
  earRight: THREE.Group
  eyeIrisLeft: THREE.Mesh
  eyeIrisRight: THREE.Mesh
  tailBase: THREE.Group
  tailMid: THREE.Group
  tailTip: THREE.Mesh
  legGroupFL: THREE.Group
  legGroupFR: THREE.Group
  legGroupBL: THREE.Group
  legGroupBR: THREE.Group
}

// Shared materials
function makeMat(color: number, roughness = 0.85, flat = true): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, flatShading: flat })
}

const matBody    = makeMat(CAT_BODY)
const matPoint   = makeMat(CAT_POINT)
const matEye     = makeMat(CAT_EYE, 0.1, false)
const matPupil   = makeMat(CAT_PUPIL, 0.05, false)
const matNose    = makeMat(CAT_NOSE, 0.8)
const matInnerEar = makeMat(CAT_INNER_EAR, 0.9)

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat)
  m.castShadow = true
  return m
}

function buildLeg(isBack: boolean): THREE.Group {
  const legGroup = new THREE.Group()

  // Thigh — slender Siamese proportions
  const thighH = isBack ? 0.20 : 0.17
  const thighR = isBack ? 0.032 : 0.026
  const thigh = mesh(new THREE.CylinderGeometry(thighR * 0.8, thighR, thighH, 5), matBody)
  thigh.position.y = -thighH / 2
  legGroup.add(thigh)

  // Shin
  const shinGroup = new THREE.Group()
  shinGroup.position.y = -thighH
  const shinH = 0.19
  const shin = mesh(new THREE.CylinderGeometry(0.018, 0.024, shinH, 5), matBody)
  shin.position.y = -shinH / 2
  shinGroup.add(shin)

  // Paw
  const pawGroup = new THREE.Group()
  pawGroup.position.y = -shinH
  const paw = mesh(new THREE.BoxGeometry(0.052, 0.036, 0.075), matPoint)
  paw.position.set(0.008, -0.018, 0.012)
  pawGroup.add(paw)
  shinGroup.add(pawGroup)
  legGroup.add(shinGroup)

  return legGroup
}

function buildEar(side: -1 | 1): THREE.Group {
  const g = new THREE.Group()

  // Outer ear (4-sided cone = low-poly triangle)
  const outer = mesh(new THREE.ConeGeometry(0.065, 0.12, 4), matPoint)
  outer.rotation.z = side * 0.15
  outer.position.y = 0.06
  g.add(outer)

  // Inner ear
  const inner = mesh(new THREE.ConeGeometry(0.038, 0.08, 4), matInnerEar)
  inner.rotation.z = side * 0.15
  inner.position.set(side * 0.008, 0.065, 0.01)
  g.add(inner)

  return g
}

function buildEye(): { group: THREE.Group; iris: THREE.Mesh } {
  const g = new THREE.Group()

  const iris = mesh(new THREE.SphereGeometry(0.035, 8, 6), matEye)
  g.add(iris)

  const pupil = mesh(new THREE.SphereGeometry(0.018, 6, 4), matPupil)
  pupil.position.z = 0.02
  g.add(pupil)

  return { group: g, iris }
}

export function buildKahlua(): KahluaNodes {
  const root = new THREE.Group()

  // ── Body ────────────────────────────────────────────────────────────────────
  const bodyGroup = new THREE.Group()
  bodyGroup.position.set(0, 0.22, 0)

  const body = mesh(new THREE.SphereGeometry(1, 8, 6), matBody)
  body.scale.set(0.075, 0.10, 0.27)  // very narrow width, long Z — Siamese tube
  bodyGroup.add(body)

  // Belly
  const belly = mesh(new THREE.SphereGeometry(1, 6, 4), matBody)
  belly.scale.set(0.065, 0.065, 0.22)
  belly.position.set(0, -0.055, 0)
  bodyGroup.add(belly)

  root.add(bodyGroup)

  // ── Neck ────────────────────────────────────────────────────────────────────
  const neckGroup = new THREE.Group()
  neckGroup.position.set(0, 0.29, 0.16)

  const neck = mesh(new THREE.CylinderGeometry(0.038, 0.048, 0.10, 6), matBody)
  neck.rotation.x = -0.3
  neckGroup.add(neck)
  root.add(neckGroup)

  // ── Head ────────────────────────────────────────────────────────────────────
  const headGroup = new THREE.Group()
  headGroup.position.set(0, 0.365, 0.24)

  // Skull (back part — body color)
  const skull = mesh(new THREE.SphereGeometry(1, 8, 6), matBody)
  skull.scale.set(0.085, 0.082, 0.09)
  skull.position.set(0, 0.01, -0.02)
  headGroup.add(skull)

  // Face/mask (dark seal point — slightly larger, covers front)
  const face = mesh(new THREE.SphereGeometry(1, 8, 6), matPoint)
  face.scale.set(0.082, 0.078, 0.085)
  face.position.set(0, -0.005, 0.01)
  headGroup.add(face)

  // Muzzle
  const muzzle = mesh(new THREE.SphereGeometry(1, 6, 4), matBody)
  muzzle.scale.set(0.038, 0.03, 0.035)
  muzzle.position.set(0, -0.018, 0.082)
  headGroup.add(muzzle)

  // Nose
  const nose = mesh(new THREE.SphereGeometry(0.01, 4, 3), matNose)
  nose.position.set(0, -0.008, 0.092)
  headGroup.add(nose)

  // Ears
  const earLeft = buildEar(-1)
  earLeft.position.set(-0.055, 0.075, -0.01)
  headGroup.add(earLeft)

  const earRight = buildEar(1)
  earRight.position.set(0.055, 0.075, -0.01)
  headGroup.add(earRight)

  // Eyes
  const leftEyeData = buildEye()
  leftEyeData.group.position.set(-0.038, 0.012, 0.072)
  headGroup.add(leftEyeData.group)

  const rightEyeData = buildEye()
  rightEyeData.group.position.set(0.038, 0.012, 0.072)
  headGroup.add(rightEyeData.group)

  // Whiskers — 3 per side
  const whiskerMat = new THREE.LineBasicMaterial({ color: CAT_WHISKER })
  for (const side of [-1, 1] as const) {
    for (let w = 0; w < 3; w++) {
      const pts = [
        new THREE.Vector3(0, -0.015 + w * 0.008, 0.09),
        new THREE.Vector3(side * (0.1 + w * 0.02), -0.01 + w * 0.006, 0.085),
      ]
      const wGeo = new THREE.BufferGeometry().setFromPoints(pts)
      headGroup.add(new THREE.Line(wGeo, whiskerMat))
    }
  }

  root.add(headGroup)

  // ── Tail ────────────────────────────────────────────────────────────────────
  const tailBase = new THREE.Group()
  tailBase.position.set(0, 0.22, -0.248)

  const tailBaseMesh = mesh(new THREE.CylinderGeometry(0.02, 0.028, 0.15, 5), matBody)
  tailBaseMesh.position.y = 0.075
  tailBase.add(tailBaseMesh)

  const tailMid = new THREE.Group()
  tailMid.position.y = 0.15

  const tailMidMesh = mesh(new THREE.CylinderGeometry(0.014, 0.02, 0.14, 5), matBody)
  tailMidMesh.position.y = 0.07
  tailMid.add(tailMidMesh)

  const tailTip = mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.1, 5), matPoint)
  tailTip.position.y = 0.19
  tailMid.add(tailTip)

  tailBase.add(tailMid)
  root.add(tailBase)

  // ── Legs ────────────────────────────────────────────────────────────────────
  const legGroupFL = buildLeg(false)
  legGroupFL.position.set(-0.058, 0.16, 0.150)
  root.add(legGroupFL)

  const legGroupFR = buildLeg(false)
  legGroupFR.position.set(0.058, 0.16, 0.150)
  root.add(legGroupFR)

  const legGroupBL = buildLeg(true)
  legGroupBL.position.set(-0.055, 0.185, -0.155)
  root.add(legGroupBL)

  const legGroupBR = buildLeg(true)
  legGroupBR.position.set(0.055, 0.185, -0.155)
  root.add(legGroupBR)

  // Scale the whole cat uniformly
  root.scale.setScalar(0.9)

  return {
    root,
    bodyGroup,
    body,
    neckGroup,
    headGroup,
    earLeft,
    earRight,
    eyeIrisLeft: leftEyeData.iris,
    eyeIrisRight: rightEyeData.iris,
    tailBase,
    tailMid,
    tailTip,
    legGroupFL,
    legGroupFR,
    legGroupBL,
    legGroupBR,
  }
}
