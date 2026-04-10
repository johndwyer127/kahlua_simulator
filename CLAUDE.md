# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev      # Start dev server at localhost:3000
npm run build    # Type-check + Vite production build
npm run preview  # Preview production build
npx tsc --noEmit # Type-check only (no emit)
npm run test          # Run full test suite (Vitest)
npm run test:watch    # Watch mode — re-runs affected tests on save
npm run test:coverage # Coverage report in ./coverage/
```

## Testing

Run `npm run test` before and after any feature work to catch regressions.

Tests live in `src/__tests__/`, mirroring the `src/` structure:
- `utils/MathUtils.test.ts` — lerp, clamp, randomRange, lerpAngle
- `collision/CollisionWorld.test.ts` — AABB sweep logic
- `cat/KahluaGeometry.test.ts` — mesh hierarchy and initial transforms
- `cat/KahluaAnimator.test.ts` — animation value ranges, walk/sit/blink
- `cat/KahluaAI.test.ts` — state machine transitions and waypoint selection

**When adding a new feature**, add tests for any logic that is deterministic and has no WebGL dependency (pure math, state machines, stat systems, collision). Do not test `Renderer.ts`, `PlayerController.ts`, or anything that requires a browser DOM or WebGL context.

**Testing patterns to follow:**
- Use `vi.spyOn(Math, 'random').mockReturnValueOnce(n)` to control random sequences; restore with `vi.restoreAllMocks()` in `afterEach`
- Note: in `KahluaAI`, `stateTimeout` field initializer claims `Math.random()` call #1 (before the constructor body), `waypointIdx` claims call #2
- Simulate time by looping small `dt` steps (e.g. `for 120 × update(0.016)`) rather than one large `dt`, to avoid lerp overshoot
- Access private fields/methods via `(instance as any).field` when setting up known state
- Three.js geometry classes (`Vector3`, `Box3`, `Group`, `Mesh`, etc.) work in Node without WebGL — use them freely in tests

## Visual debugging

For visual/animation bugs, **implement the most obvious fix first, then test visually** — do not attempt to prove correctness analytically through coordinate math. If unsure whether a value looks right, ask for permission to run `npm run dev` and open the browser to check.

`npm run dev` starts the dev server at `localhost:3000`. After applying a fix, run the server, observe the result, and iterate. One focused visual test is faster and more reliable than extended static analysis.

## Roadmap
The project roadmap, with phases and features for each phrase, with detailed descriptions of each feature is located at `src/roadmap.md`. When starting a new feature for the first time, challenge yourself to ask clarifying questions about the implementation. Update this as features are completed.

## Architecture

Browser-based 3D game. No external 3D models — all geometry is procedural Three.js primitives.

**Entry point:** `src/main.ts` → `App.ts` orchestrates the game loop.

**Game loop** (`App.ts`):
```
tick(dt):
  playerController.update(dt)   // input → camera movement
  kahlua.update(dt)             // AI state → animator
  renderer.render(scene, camera)
```

**Subsystems:**
- `src/renderer/` — WebGLRenderer wrapper with shadows + ACES tone mapping
- `src/world/` — Scene, lighting, apartment geometry, furniture, Chicago skyline
- `src/player/PlayerController.ts` — Pointer Lock + WASD, AABB collision sweep
- `src/collision/CollisionWorld.ts` — Static AABB list; axis-separated sweep for player
- `src/cat/` — Kahlua the Siamese cat (geometry, animations, AI)
- `src/constants.ts` — All colors, room dimensions, speeds, cat waypoints
- `src/utils/` — `MathUtils.ts` (lerp, clamp, lerpAngle, randomRange), `GeometryUtils.ts`

**Cat system** (`src/cat/`):
- `KahluaGeometry.ts` — Builds the cat `Group` from Three.js primitives; exports `KahluaNodes` (named refs to each animatable part)
- `KahluaAnimator.ts` — Procedural sin-wave animations (breathing, tail sway, blink, walk cycle, sit tuck). No `AnimationMixer`.
- `KahluaAI.ts` — State machine: `idle_stand → walking → idle_stand` (30% chance to `idle_sit`). 10 hand-placed waypoints in `constants.ts`.
- `Kahlua.ts` — Facade: wires AI → animator, applies position/rotation to scene group

**Room:** 8m W × 6m D × 3m H. West wall (`x = -4`) has 3 tall windows with glass panels + exterior Chicago skyline beyond.

**Kahlua:** Seal Point Siamese. Body `#C4A882`, points `#2C1810`, eyes `#4FC3F7`. All `flatShading: true` for low-poly look.
