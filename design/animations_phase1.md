 Plan: Richer Animations (Phase 1)                      

 Context

 The roadmap's Phase 1 "richer animations" feature calls for 6 new cat behaviors — grooming, slow blink, loaf pose, stretch
 on wake, kneading, and zoomie sprint — plus smooth blended transitions. The existing system has 3 AI states and a lerp-based
  animator. This plan extends both by adding 5 new AI states and 4 new lerp-driven pose methods, keeping the same patterns
 already in the code.

 ---
 Critical Files

 - src/constants.ts — add speed/duration/blink constants
 - src/cat/KahluaAI.ts — new CatState union, transitions, knead logic
 - src/cat/KahluaAnimator.ts — new AnimState union, lerp fields, pose methods
 - src/__tests__/cat/KahluaAI.test.ts — new state transition tests
 - src/__tests__/cat/KahluaAnimator.test.ts — new animation tests
 - src/cat/Kahlua.ts — no changes needed (passes state + speed through unchanged)
 - src/cat/KahluaGeometry.ts — no changes needed (existing nodes are sufficient)

 ---
 Step 1 — constants.ts

 Add to the // Cat section:

 export const CAT_ZOOM_SPEED       = 1.8   // sprint speed (~3× walk)
 export const CAT_STRETCH_DURATION = 1.5   // seconds for the stretch state
 export const CAT_SLOW_BLINK_T     = 0.30  // close/open time for calm slow blink
 export const CAT_FAST_BLINK_T     = 0.06  // existing blink speed (now named)

 ---
 Step 2 — KahluaAnimator.ts — update AnimState

 New union (KahluaAI imports this type via import { AnimState } from './KahluaAnimator'):

 export type AnimState =
   | 'idle_stand' | 'idle_sit' | 'idle_loaf' | 'idle_groom'
   | 'idle_knead' | 'stretching' | 'walking' | 'walking_zoom'

 New private fields (add alongside sitAmount):

 private loafAmount   = 0
 private groomAmount  = 0
 private stretchAmount = 0
 private stretchTimer  = 0
 private kneadTimer    = 0
 private prevState: AnimState = 'idle_stand'

 Updated update() structure

 update(dt, state, walkSpeed = 0):
   this.t += dt

   // Reset stretchTimer when entering 'stretching' for the first time
   if (state === 'stretching' && this.prevState !== 'stretching') this.stretchTimer = 0
   this.prevState = state

   // 1. Breathing (unchanged)
   // 2. Head idle bob (unchanged)
   // 3. Ear twitches (unchanged)

   // 4. Tail — extend existing branches:
   //   walking OR walking_zoom → tail up (zoom also streams back, see below)
   //   idle_loaf → applyLoaf handles tail; suppress normal sway
   //   else → relaxed sway (unchanged)

   // 5. Blink — derive slow flag, pass to updateBlink
   const slowBlink = state === 'idle_sit' || state === 'idle_loaf' || state === 'idle_knead'
   this.updateBlink(dt, slowBlink)

   // 6. Lerp all amounts toward targets
   const targetSit    = (state==='idle_sit'||state==='idle_knead') ? 1 : 0
   const targetLoaf   = state === 'idle_loaf'  ? 1 : 0
   const targetGroom  = state === 'idle_groom' ? 1 : 0

   this.sitAmount   = lerp(this.sitAmount,   targetSit,   dt * 2.5)
   this.loafAmount  = lerp(this.loafAmount,  targetLoaf,  dt * 2.0)
   this.groomAmount = lerp(this.groomAmount, targetGroom, dt * 2.0)

   // stretchAmount driven by bell curve
   if (state === 'stretching') this.stretchTimer += dt
   const p = Math.min(this.stretchTimer / CAT_STRETCH_DURATION, 1)
   const stretchPeak = p < 0.5 ? p * 2 : (1 - p) * 2
   this.stretchAmount = lerp(this.stretchAmount, stretchPeak, dt * 4)

   // 7. Apply poses in conflict-safe order:
   //   a. applySit(sitAmount * (1 - stretchAmount))  — sit yields as stretch takes over
   //   b. applyLoaf(loafAmount)                       — overrides root.y if active
   //   c. applyStretch(stretchAmount)                 — overrides legs if active
   //   d. applyGroom(groomAmount, t)
   //   e. applyKnead(dt) — internally guarded: only active if state === 'idle_knead'

   // 8. Walk cycle — guard on walking OR walking_zoom (see zoom section below)
   // 9. Leg rest return — guard: not walking/zoom and not sit/loaf/stretch

 New pose methods

 applyLoaf(amount) — loaf pose (deeper sit, legs fully tucked, tail wraps):
 root.position.y      → lerp(0, -0.11, amount)        // lower than sit's -0.08
 bodyGroup.position.y → lerp(0.22, 0.19, amount)      // body squish
 legGroupFL.rotation.x → lerp(current, -0.7*amount, 0.12)
 legGroupFR.rotation.x → lerp(current, -0.7*amount, 0.12)
 legGroupBL.rotation.x → lerp(current,  0.6*amount, 0.12)
 legGroupBR.rotation.x → lerp(current,  0.6*amount, 0.12)
 tailBase.rotation.x  → lerp(current, amount*0.7, 0.08)   // tail curls tight
 tailBase.rotation.z  = Math.sin(t*0.4) * 0.15 * amount   // slow tight sway
 tailMid.rotation.z   → lerp(current, amount*0.5, 0.08)   // wraps forward
 headGroup.position.y → lerp(0.365, 0.355, amount)        // head tucked
 headGroup.rotation.x → lerp(current, amount*0.08, 0.1)   // nose down

 applyGroom(amount, t) — raise FR paw to face + head tilt:
 legGroupFR.rotation.x → lerp(current, -1.4*amount, 0.1)  // paw swings up
 legGroupFR.rotation.z → lerp(current, -0.3*amount, 0.1)  // angles inward
 // Paw sweep oscillation (only when fully into groom)
 if (amount > 0.8): legGroupFR.rotation.x += Math.sin(t*3.5) * 0.25
 headGroup.rotation.z → lerp(current, -0.18*amount, 0.08) // tilt toward paw
 headGroup.rotation.x → lerp(current,  0.12*amount, 0.08) // nose down
 neckGroup.rotation.x → lerp(current, -0.10*amount, 0.08) // neck cranes

 applyStretch(amount) — wake stretch (front legs forward, rear raised, body elongated):
 legGroupFL.rotation.x → lerp(current,  0.9*amount, 0.15)  // reach forward
 legGroupFR.rotation.x → lerp(current,  0.9*amount, 0.15)
 legGroupBL.rotation.x → lerp(current, -0.6*amount, 0.15)  // push back/up
 legGroupBR.rotation.x → lerp(current, -0.6*amount, 0.15)
 body.scale.z          → lerp(current, 0.27+0.04*amount, 0.1) // elongate
 bodyGroup.rotation.x  → lerp(current, -0.15*amount, 0.1)  // rear rises
 headGroup.rotation.x  → lerp(current,  0.25*amount, 0.1)  // head dips
 headGroup.position.y  → lerp(0.365, 0.345, amount)
 // When not stretching, restore scale.z: lerp(current, 0.27, dt*3)

 applyKnead(dt) — additive front leg pressing during idle_knead:
 if (state !== 'idle_knead') { this.kneadTimer = 0; return }
 this.kneadTimer += dt
 const freq = 1.8  // slow deliberate
 // Rectified sine: each leg only presses DOWN (no lift)
 pressFL = Math.max(0, Math.sin(kneadTimer * freq))           * 0.35
 pressFR = Math.max(0, Math.sin(kneadTimer * freq + Math.PI)) * 0.35
 legGroupFL.rotation.x -= pressFL  // additive on top of sit tuck
 legGroupFR.rotation.x -= pressFR

 Slow blink — update updateBlink(dt, slow)

 Change signature to accept slow: boolean. Inside, derive timings:
 const CLOSE_T = slow ? CAT_SLOW_BLINK_T : CAT_FAST_BLINK_T
 const OPEN_T  = slow ? CAT_SLOW_BLINK_T : CAT_FAST_BLINK_T
 Rest of logic unchanged.

 Zoom walk cycle changes

 In the existing walk block, change guard to state === 'walking' || state === 'walking_zoom':
 const amp = state === 'walking_zoom' ? 0.60 : 0.45  // exaggerated amplitude
 // freq uses walkSpeed (1.8 for zoom → freq=18, vs 0.6→freq=6)
 // Body bob amplitude doubles for zoom: * 0.008 vs * 0.004
 // Zoom-specific tail: stream back on walking_zoom
 if (state === 'walking_zoom') {
   n.tailBase.rotation.x = lerp(n.tailBase.rotation.x, -0.9, dt * 6)
   n.tailMid.rotation.x  = lerp(n.tailMid.rotation.x,  -0.4, dt * 4)
 }

 ---
 Step 3 — KahluaAI.ts

 New CatState type

 type CatState =
   | 'idle_stand' | 'idle_sit' | 'idle_loaf' | 'idle_groom'
   | 'idle_knead' | 'stretching' | 'walking' | 'walking_zoom'

 New private field

 private kneadCheckDone = false

 Updated transition() — reset knead flag:

 private transition(next: CatState, timeout: number): void {
   this.state = next
   this.timer = 0
   this.stateTimeout = timeout
   this.kneadCheckDone = false
 }

 Updated idle_stand case — new probability split:

 roll < 0.22  → idle_sit   (randomRange(5, 20))
 roll < 0.32  → idle_loaf  (randomRange(8, 25))
 roll < 0.42  → idle_groom (randomRange(4, 10))
 else         → walk; if secondary roll < 0.05 → walking_zoom (timeout 12), else walking (timeout 30)

 Updated idle_sit case — knead check + stretch exit:

 if (!this.kneadCheckDone && this.timer >= 2.0) {
   this.kneadCheckDone = true
   if (Math.random() < 0.15) {
     this.transition('idle_knead', randomRange(4, 10)); break
   }
 }
 if (this.timer >= this.stateTimeout) {
   this.transition('stretching', CAT_STRETCH_DURATION + 0.1)
 }

 New idle_loaf case:

 currentSpeed = 0
 if (timer >= stateTimeout) → transition('stretching', CAT_STRETCH_DURATION + 0.1)

 New idle_groom case:

 currentSpeed = 0
 if (timer >= stateTimeout) → transition('idle_stand', randomRange(2, 5))

 New idle_knead case:

 currentSpeed = 0
 if (timer >= stateTimeout) → transition('idle_sit', randomRange(5, 15))

 New stretching case:

 currentSpeed = 0
 if (timer >= stateTimeout) → transition('idle_stand', randomRange(2, 5))

 New walking_zoom case:

 - Identical logic to walking but uses CAT_ZOOM_SPEED instead of CAT_WALK_SPEED
 - lerpAngle turn rate: 8.0 * dt (vs 4.0 — turns faster)

 ---
 Step 4 — Tests

 KahluaAI.test.ts — new describe blocks:

 - idle_stand transitions (extended) — test loaf (roll 0.25), groom (roll 0.35), zoom (secondary roll 0.01)
 - stretching state — test sit→stretch, loaf→stretch, stretch→stand after duration, speed=0
 - idle_knead state — test knead fires at timer≥2 with roll<0.15; doesn't fire with roll≥0.15; doesn't re-check same session;
  returns to idle_sit on timeout
 - idle_groom state — test returns to idle_stand on timeout
 - walking_zoom state — test currentSpeed = CAT_ZOOM_SPEED, position moves, arrives → idle_stand

 KahluaAnimator.test.ts — new describe blocks:

 - loaf pose — root.position.y < -0.09 after 120 frames; front legs more tucked than sit
 - grooming — legGroupFR.rotation.x < -0.5 after 120 frames; headGroup.rotation.z < -0.05
 - stretch — legGroupFL.rotation.x > 0.3 at peak (~45 frames); headGroup.position.y < 0.365; legs return near 0 after full
 duration + 120 stand frames
 - kneading — FL and FR rotation.x differ by > 0.01 during idle_knead (asymmetric press)
 - slow blink — at 0.03s into blink, idle_sit eye is MORE open than idle_stand eye (same nextBlink trigger)
 - zoom walk — legGroupFL.rotation.x amplitude > 0.45 at sin=1 timing

 ---
 Verification

 1. npm run test — all existing tests must pass plus new ones
 2. npm run dev — watch Kahlua in-browser: should now sit, loaf (brick shape), groom (paw at face), stretch on waking, knead
 (bread-making front legs), and sprint occasionally
 3. Slow blink visible during sit/loaf — eyes close and open over ~0.6s vs the normal snap
 4. Transitions feel smooth — no pops between states due to lerp system