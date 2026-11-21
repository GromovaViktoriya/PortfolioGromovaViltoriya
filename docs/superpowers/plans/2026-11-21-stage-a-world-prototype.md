# Stage A — World Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A browser prototype where vertical scroll drives the kei truck through the whole panorama: wheels turn, the tunnel hill fades on entry and returns on exit, headlights light up inside — no text cards yet.

**Architecture:** Pure TypeScript modules hold all world math (scale, route, camera, wheels, tunnel state) and are unit-tested. React components render static layers from `assets-build/layout.json` once; a single GSAP ScrollTrigger (pin + scrub) computes the route state per frame and writes transforms/opacity straight to DOM refs (no React re-render per frame).

**Tech Stack:** React 19, TypeScript, Vite, SCSS Modules, GSAP 3 (ScrollTrigger, `@gsap/react`), Vitest + Testing Library + jsdom.

**Spec:** `docs/superpowers/specs/2026-11-21-portfolio-road-v3.2.md` (sections 3, 5 «02» / «04a», 8, 12 «Этап A»).

## Global Constraints

- Stage: one pinned `RoadStage`, height `100svh`; ScrollTrigger `pin: true`, `scrub: 1`.
- Scale: `s = clamp(0.68, stageHeight / 950, 1.05)`; world base height `900`; world aligned to the stage bottom.
- World width `12552` world px; coordinates in `layout.json` are world px with `y` from the top of the 900px world.
- Truck stands at `22–28%` of viewport width from the left (use `0.25`); it is drawn as ONE group in `layout.truck.order`; no world layer is ever placed between truck parts.
- Arch halves, hill cover and stop props move at exactly the world speed (`1.0`).
- Wheel rotation is derived from world position: standing still ⇒ wheels still; scrolling back ⇒ wheels turn back.
- Stop labels: `hero`, `ritmfit`, `tmdb`, `catch-google`, `skills`, `contact`.
- Images: WebP with `srcSet` 1x/2x from `layout.json`; panorama tiles `01–02` get `fetchpriority="high"`.
- Every state is reversible on scroll back (hill, headlights, wheels).
- Code lives in `site/`; `assets-build/` stays the single asset source (copied, never edited by hand).

## Review Focus

1. **Window resize mid-scroll** (s changes, e.g. 1440×900 → 1366×768): truck must stay on the asphalt and camera must not jump to another stop → `cameraXFor` test with two viewports (Task 2) + ScrollTrigger `invalidateOnRefresh` (Task 4).
2. **Scroll to the very end / overscroll:** no empty strip right of x=12552 → `cameraXFor` clamp test (Task 2).
3. **Scrolling backwards through the tunnel:** hill returns, headlights turn off → `tunnelState` symmetry test (Task 2).
4. **Very short window (≤ 646px tall) and very tall (≥ 1000px):** scale clamps at 0.68 / 1.05 → `worldScale` tests (Task 2).
5. **Seams between panorama tiles at fractional scale/offset:** offsets snapped to device pixels → `snapPx` test (Task 2) and visual check (Task 4).

---

## File Structure

```
.gitignore                      # node_modules, dist, *.psd, герои и сцены/, .superpowers/
site/
  package.json, vite.config.ts, tsconfig*.json, index.html
  scripts/sync-assets.mjs       # copies ../assets-build → public/assets
  src/
    main.tsx, App.tsx, styles/global.scss
    world/layout.ts             # types + typed access to layout.json
    world/scale.ts              # worldScale, snapPx
    world/route.ts              # STOPS, buildRoute, routeAt, cameraXFor
    world/wheel.ts              # wheelRotationDeg
    world/tunnel.ts             # tunnelState
    world/*.test.ts
    widgets/RoadStage/RoadStage.tsx + .module.scss   # pinned stage, layer stack
    widgets/RoadStage/useRoadScroll.ts                # ScrollTrigger → DOM refs
    widgets/RoadStage/DebugHud.tsx                     # ?debug overlay
    features/world/WorldLayer.tsx + .module.scss       # panorama + props of one plane
    features/world/Sky.tsx
    features/truck/Truck.tsx + .module.scss            # truck group + headlight cone
    features/*/*.test.tsx
```

---

### Task 1: Project scaffold and typed layout

**Files:**
- Create: `.gitignore`, `site/` (Vite React-TS template), `site/scripts/sync-assets.mjs`, `site/src/world/layout.ts`
- Test: `site/src/world/layout.test.ts`

**Interfaces:**
- Produces:
  - `type Plane = 'behind-truck' | 'front-of-truck'`
  - `interface Placed { file: string; file2x: string | null; density2x: number; x: number; y: number; w: number; h: number }`
  - `interface WorldLayerEntry extends Placed { id: string; z: number; plane: Plane; visible: boolean }`
  - `interface Layout { world: { width: number; height: number }; panorama: Placed[]; layers: WorldLayerEntry[]; truck: TruckLayout }` where `TruckLayout` mirrors `layout.json.truck` (`scale`, `anchor {x,y}`, `order: string[]`, `parts: Record<string, Placed>`, `wheels: Record<'front'|'rear', {cx,cy,r}>`, `groundY`, `driver: Record<string, Placed>`, `cat: Record<string, Placed>`, `cargo: Record<string, {closed: Placed; open: Placed; z: number}>`)
  - `layout: Layout` (default import of `public/assets/layout.json` cast once here)
  - `assetUrl(file: string): string` → `/assets/${file}`
  - `srcSetOf(p: Placed): string` → `"<1x> 1x, <2x> 2x"` (1x only when `file2x` is null)

- [ ] **Step 1:** At repo root run `git init`; add `.gitignore` with `node_modules/`, `dist/`, `*.psd`, `герои и сцены/`, `.superpowers/`. In `site/` run `npm create vite@latest . -- --template react-ts`, then `npm i gsap @gsap/react` and `npm i -D sass vitest jsdom @testing-library/react @testing-library/jest-dom`. Add scripts: `"sync-assets": "node scripts/sync-assets.mjs"`, `"predev": "npm run sync-assets"`, `"prebuild": "npm run sync-assets"`, `"test": "vitest run"`. Vitest env `jsdom`; `resolveJsonModule: true`. Add `public/assets/` to `.gitignore` (generated).
- [ ] **Step 2:** `sync-assets.mjs` copies `../assets-build` recursively into `public/assets` (`fs.cpSync(src, dst, { recursive: true })`, wipe `dst` first). Run `npm run sync-assets`; expect `public/assets/layout.json` to exist.
- [ ] **Step 3: Write the failing test** `layout.test.ts`:
  - `layout.world.width === 12552`, `layout.panorama.length === 8`, every panorama tile has `file2x`
  - `layout.truck.order` equals `['truck-body','driver','truck-wheel-rear','truck-wheel-front','truck-cab-overlay','cargo','truck-cargo-panel','cat']`
  - every `layers[i].plane` is one of the two planes; ids include `tunnel-hill-cover`, `tunnel-entry-arch-left`, `tunnel-entry-arch-right`, `tunnel-exit-arch-left`, `tunnel-exit-arch-right`
  - `srcSetOf({file:'a.webp', file2x:'a@2x.webp', …})` → `'/assets/a.webp 1x, /assets/a@2x.webp 2x'`; with `file2x: null` → `'/assets/a.webp 1x'`
- [ ] **Step 4:** `npm test -- layout` → FAIL (module missing).
- [ ] **Step 5:** Implement `layout.ts` per Interfaces.
- [ ] **Step 6:** `npm test -- layout` → PASS.
- [ ] **Step 7:** Commit `chore: scaffold site and typed asset layout`.

---

### Task 2: World math (pure)

**Files:**
- Create: `site/src/world/scale.ts`, `route.ts`, `wheel.ts`, `tunnel.ts`
- Test: `site/src/world/scale.test.ts`, `route.test.ts`, `wheel.test.ts`, `tunnel.test.ts`

**Interfaces:**
- Consumes: `layout` (Task 1) for world width, truck size and wheel radius.
- Produces:
  - `worldScale(stageHeight: number): number`
  - `snapPx(value: number, dpr: number): number` — rounds to the nearest device pixel (`Math.round(v * dpr) / dpr`)
  - `type StopId = 'hero'|'ritmfit'|'tmdb'|'catch-google'|'skills'|'contact'`
  - `STOPS: { id: StopId; truckX: number }[]` — `truckX` = world x of the truck's left edge (truck-body content). Initial values, tuned in Task 4: `hero 1405`, `ritmfit 2560`, `tmdb 3200`, `catch-google 3840`, `skills 6200`, `contact 11050`.
  - `ROUTE = { travelUnitsPer1000px: 1, dwellUnits: 0.7, tunnelTravelUnitsPer1000px: 1.4 }` (tunnel hops get more scroll so the short distance doesn't feel abrupt)
  - `buildRoute(stops): { segments: { kind: 'dwell'|'travel'; from: number; to: number; start: number; end: number; stop?: StopId }[]; totalUnits: number }` — starts with a dwell at `hero`, alternates travel/dwell, ends with a dwell at `contact`; `start/end` are cumulative units
  - `routeAt(route, progress: number): { truckX: number; stop: StopId | null }` — `progress` 0..1 over `totalUnits`; travel segments use ease-in-out-quad; `stop` is set only inside a dwell
  - `cameraXFor(truckX: number, viewportW: number, s: number, worldW = 12552): number` — `truckX - 0.25 * viewportW / s`, clamped to `[0, worldW - viewportW / s]`
  - `wheelRotationDeg(truckX: number, radiusWorld: number): number` — `truckX / (2π·r) · 360`
  - `tunnelState(truckX: number, truckLen: number): { hillOpacity: number; headlights: number }` with constants `ENTRY_X = 2188` (front half of entry arch), `EXIT_X = 4565` (right edge of exit arch), `FADE = 250`: hill fades 1→0 as the truck FRONT goes `ENTRY_X → ENTRY_X+FADE`, returns 0→1 as the truck REAR goes `EXIT_X → EXIT_X+FADE`; `headlights = 1 - hillOpacity`

- [ ] **Step 1: Write the failing tests**
  - `worldScale(900)` ≈ `0.947`; `worldScale(600) === 0.68`; `worldScale(1200) === 1.05`; `worldScale(768)` ≈ `0.808`
  - `snapPx(10.3, 2) === 10.5`; `snapPx(10.3, 1) === 10`
  - `buildRoute(STOPS)`: first and last segments are `dwell` at `hero` / `contact`; 6 dwells, 5 travels; `totalUnits` = sum of segment lengths
  - `routeAt(r, 0).truckX === 1405` and `.stop === 'hero'`; `routeAt(r, 1).truckX === 11050` and `.stop === 'contact'`; midpoint of a travel segment lies strictly between its `from` and `to` and `.stop === null`; `routeAt` is monotonic in `progress`
  - `cameraXFor(1405, 1440, 0.947)` ≈ `1405 - 380.1`; `cameraXFor(100, 1440, 1)` === `0`; `cameraXFor(12500, 1440, 1)` === `12552 - 1440`; for the same `truckX` at (1440, 0.947) and (1366, 0.808) the truck's screen x `(truckX - cameraX) * s` equals `0.25 * viewportW` (resize keeps the truck at 25%)
  - `wheelRotationDeg(0, 37.6) === 0`; `wheelRotationDeg(2π·37.6, 37.6)` ≈ `360`; negative distance ⇒ negative degrees
  - `tunnelState(1000, 483)` → `{hillOpacity: 1, headlights: 0}`; truck front at `2188+125` → `hillOpacity` ≈ `0.5`; `tunnelState(3200, 483).hillOpacity === 0`; truck rear at `4565+250` → `1`; same `truckX` gives the same state regardless of direction (pure function)
- [ ] **Step 2:** `npm test -- world` → FAIL.
- [ ] **Step 3:** Implement the four modules per Interfaces.
- [ ] **Step 4:** `npm test -- world` → PASS.
- [ ] **Step 5:** Commit `feat: world scale, route, camera, wheel and tunnel math`.

---

### Task 3: Static world render

**Files:**
- Create: `site/src/features/world/WorldLayer.tsx` + `.module.scss`, `Sky.tsx`, `site/src/features/truck/Truck.tsx` + `.module.scss`, `site/src/widgets/RoadStage/RoadStage.tsx` + `.module.scss`; modify `App.tsx`, `styles/global.scss`
- Test: `site/src/features/world/WorldLayer.test.tsx`, `site/src/features/truck/Truck.test.tsx`

**Interfaces:**
- Consumes: `layout`, `srcSetOf`, `assetUrl` (Task 1); `worldScale`, `cameraXFor`, `STOPS` (Task 2).
- Produces:
  - `<WorldLayer plane: Plane; includePanorama?: boolean; innerRef: Ref<HTMLDivElement> />` — a `12552×900` box; each image absolutely positioned at `left: x; top: y; width: w; height: h` (world px), `srcSet` from `srcSetOf`, `width`/`height` attributes set, `decoding="async"`; panorama tiles 01–02 `fetchPriority="high"`, others `loading="lazy"`; hill cover gets `data-id="tunnel-hill-cover"`; hidden layers (`visible: false`) not rendered
  - `<Truck innerRef: Ref<HTMLDivElement>; wheelRefs: {front: Ref; rear: Ref}; headlightRef: Ref />` — box positioned at `layout.truck.anchor` origin; children in exactly `layout.truck.order`; `driver` = `idle` frame, `cat` = `idle` frame, `cargo` = 5 closed boxes sorted by `z`; wheels are `<img>` with `transform-origin` at their centre; headlight cone is a `div` (CSS radial/conic gradient, `--color-sun`) in front of the cab, `opacity: 0`
  - `<RoadStage />` — sticky `100svh` stage: `Sky` → `WorldLayer behind-truck + panorama` → truck layer → `WorldLayer front-of-truck`. Each world layer = outer wrapper (translated in SCREEN px by `-cameraX * s`) + inner wrapper (scaled by `s`, `transform-origin: 0 100%`, bottom-aligned). The truck layer is scaled the same way but not translated; inside it the truck box sits at `top: anchor.y` (world px) and its left is set so the truck-body content lands at `0.25 * viewportW` on screen: `left = (0.25 * viewportW) / s - parts['truck-body'].x`. Values are computed once for `hero` from `window.innerWidth/innerHeight` (Task 4 makes them live)

- [ ] **Step 1: Write the failing tests**
  - `Truck.test.tsx`: rendered `img` alt/data-part order equals `['truck-body','driver','truck-wheel-rear','truck-wheel-front','truck-cab-overlay','cargo-html','cargo-css','cargo-js','cargo-git','cargo-react','truck-cargo-panel','cat']` (boxes sorted by `z`); every img has `width`/`height`; the headlight element has `opacity: 0`
  - `WorldLayer.test.tsx`: `plane="behind-truck" includePanorama` renders 8 panorama imgs first and contains `data-id="tunnel-hill-cover"` and `tunnel-entry-arch-left`; `plane="front-of-truck"` contains `tunnel-entry-arch-right`, not the hill; the `apple-tree` img has `style.left === '-137px'` (negative x preserved) ; tiles 1–2 have `fetchpriority="high"`
- [ ] **Step 2:** `npm test -- features` → FAIL.
- [ ] **Step 3:** Implement components per Interfaces; `global.scss` sets the palette tokens from spec §9 and `body { margin: 0; background: var(--color-paper) }`; `Sky` is a full-stage CSS gradient (peach `#F4B8A8` → cream `#FDEBCB`).
- [ ] **Step 4:** `npm test` → all PASS.
- [ ] **Step 5: Visual check.** `npm run dev`, open in the built-in browser at 1440×900: the hero frame matches `assets-build` rebuild (truck on the asphalt at ~25% width, apple tree at the left, tunnel hill with arches on the right, no gaps between tiles).
- [ ] **Step 6:** Commit `feat: static world and truck render from layout`.

---

### Task 4: Scroll-driven ride, debug HUD, stop tuning

**Files:**
- Create: `site/src/widgets/RoadStage/useRoadScroll.ts`, `DebugHud.tsx`; modify `RoadStage.tsx`, `site/src/world/route.ts` (tuned `STOPS`)

**Interfaces:**
- Consumes: refs from Task 3; `buildRoute`, `routeAt`, `cameraXFor`, `worldScale`, `snapPx`, `wheelRotationDeg`, `tunnelState`, `STOPS` (Task 2).
- Produces: `useRoadScroll(refs: { stage, worldBack, worldFront, truck, wheelFront, wheelRear, headlight, hill: RefObject<HTMLElement> }): { state: MutableRefObject<{progress:number; truckX:number; cameraX:number; s:number; stop:StopId|null}> }`

- [ ] **Step 1:** Implement `useRoadScroll` with `useGSAP`: register ScrollTrigger; one trigger on the stage wrapper with `pin: true`, `scrub: 1`, `start: 'top top'`, `end: () => '+=' + route.totalUnits * innerHeight`, `invalidateOnRefresh: true`. In `onUpdate(self)`: `s = worldScale(innerHeight)`, `{truckX, stop} = routeAt(route, self.progress)`, `cameraX = cameraXFor(truckX, innerWidth, s)`; write `translate3d(${-snapPx(cameraX*s, devicePixelRatio)}px,0,0)` to both world outer wrappers, `scale(s)` to the inner wrappers and the truck layer, truck box `left` per the Task 3 formula, wheel `rotate(${wheelRotationDeg(truckX, r)}deg)` with `r = layout.truck.wheels.front.r`, hill `opacity` and headlight `opacity` from `tunnelState(truckX, truckLen)` with `truckLen = layout.truck.parts['truck-body'].w`; keep the latest values in `state`. On resize, ScrollTrigger refresh recomputes `s` and the transforms (no React state).
- [ ] **Step 2:** `DebugHud` renders only with `?debug` in the URL: fixed corner box with `progress`, `truckX`, `cameraX`, `s`, `stop`, updated via `requestAnimationFrame` from `state`; plus buttons «→ next stop» that scroll to each stop's dwell start.
- [ ] **Step 3: Verify in the browser** (`npm run dev`, `?debug`) at 1366×768, 1440×900, 1920×1080:
  - wheels turn while travelling, stand still on dwells, turn back on reverse scroll;
  - truck passes BEHIND `tunnel-entry-arch-right` and in front of `tunnel-entry-arch-left`; boxes and cat stay inside the truck group (never above the arch stone);
  - hill fades out right after the entry arch, back in after the exit; headlight cone visible only inside;
  - at the end no empty area right of the panorama; no tile seams;
  - resize mid-ride keeps the truck on the asphalt at ~25%.
- [ ] **Step 4:** Tune `STOPS[].truckX` so each stop frames well at 1440×900 (ritmfit/tmdb/catch-google with free wall to the right of the truck for future cards; skills in the open valley; contact with the city lights in view). Update the Task 2 route tests' expected first/last values if `hero`/`contact` change, run `npm test` → PASS.
- [ ] **Step 5:** Run `npm run build` → exit 0, no type errors.
- [ ] **Step 6:** Commit `feat: scroll-driven ride with tunnel hill and debug HUD`.
- [ ] **Step 7: Checkpoint.** Show Viktoriya the ride at 1440×900 (built-in browser) and collect what to tweak before Stage B.
