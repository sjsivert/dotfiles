# Motion recipes

These patterns come from a real 92-second film. Since then the moves have been rewritten from easing curves to springs. Every snippet assumes the template's kit (`S2.spring`, `S2.track`, `S2.SPRING`, `S2.prog`, `S2.lerp`, `S2.mix`, `S2.rgb`, `S2.C`) and runs inside a scene's `render(t, lt, ctx)`. Copy what you need and adapt it.

## Contents

0. [Springs](#0-springs)
1. [Camera over a world space](#1-camera-over-a-world-space)
2. [Dot-grid maps, markers, labels, arcs](#2-dot-grid-maps-markers-labels-arcs)
3. [Transitions](#3-transitions)
4. [Isometric block field](#4-isometric-block-field)
5. [Rebuilt product UI](#5-rebuilt-product-ui)
6. [Text, counters, cards](#6-text-counters-cards)
7. [Photos and footage](#7-photos-and-footage)
8. [Persistent HUD: logo and chapter line](#8-persistent-hud-logo-and-chapter-line)
9. [Real output from an API](#9-real-output-from-an-api)

## 0. Springs

Cheap motion slides from A to B along a fixed curve. Expensive motion has weight: it speeds up, overshoots a hair and settles. Every move in the film is a closed-form spring, so it stays a pure function of time.

| Call | Use |
|---|---|
| `S2.spring(t - start, S2.SPRING.type)` | 0 → 1 from `start`. Type: no overshoot, visually done after ~0.55 s. |
| `S2.SPRING.ui` | Buttons, cards, the cursor: ~1 % overshoot, ~0.4 s. Stiffer feels snappier. |
| `S2.SPRING.heavy` | Logos, maps, the camera: weighty, ~0.8 s. Softer feels heavier. |
| `{ k: 40, d: 13 }` | A custom, slow spring (~1.2 s). Keep `d` at about `2·√k` or a little less, or it bounces. |
| `S2.spring((t - a) * 0.5, s)` | The same spring at half speed. |
| `S2.track(t, [[t0, v0], [t1, v1], …], s)` | A value with several targets. One spring per change, stacked. Never restart a spring. |
| `S2.inOut(t, tin, tout, s)` | 0 → 1 at `tin`, back to 0 at `tout`. |
| `S2.prog(t, a, b)` | Linear. Only for continuous things: typing, a wave front, a slow drift, an opacity envelope. |

- **Times are starts, not windows.** A spring starts at its time and takes its own time to settle. To finish by a deadline, start it early enough: a type spring is visually done after 0.55 s and exact after about 1 s.
- **Stagger by offsetting the start:** `S2.spring(t - a - i * 0.08, s)`.
- **Exact rest states.** A spring snaps to exactly 1 once it has settled, so loop seams and holds are pixel-identical.
- **Overshoot on UI, none on type.** Large type overshooting reads as wobble.

## 1. Camera over a world space

Lay content out in a fixed "world" (for example 1920×1080 map space). Then move a camera `{x, y, z}` over it, where `x, y` is the world point at the centre of the screen and `z` is the zoom. Put the keyframes in one place so that every scene sharing the world agrees on where the camera is.

```js
// [start time, framing]. Each change starts a spring; changing target mid-move stays smooth.
const KEYS = [[0, FULL], [3.9, NORWAY], [8.2, { x: P.x, y: P.y, z: 16 }]];
const along = (k, f = (v) => v) => KEYS.map(([t, c]) => [t, f(c[k])]);
const KX = along('x'), KY = along('y'), KZ = along('z', Math.log);
// Zoom is tracked in log space: every doubling takes the same time, so a dive reads as steady flight.
const cam = (t) => ({
  x: S2.track(t, KX, S2.SPRING.heavy),
  y: S2.track(t, KY, S2.SPRING.heavy),
  z: Math.exp(S2.track(t, KZ, S2.SPRING.heavy)),
});
const toScreen = (cm, x, y) => [(x - cm.x) * cm.z + S2.WIDTH / 2, (y - cm.y) * cm.z + S2.HEIGHT / 2];
```

- **Frame the text column.** Choose framings so the subject sits on the side opposite the text. Check the framing against the HUD at both the widest and the tightest zoom.
- **Scale radii with zoom.** A radius of `r * Math.min(cm.z, 40)` makes dots grow into big discs during a dive, which reads as flying in.
- **Dive timing.** The heavy spring makes a ×16 dive in about 0.8 s. For a slower, grander dive pass `{ k: 40, d: 13 }`.

## 2. Dot-grid maps, markers, labels, arcs

Generate the grid once with `scripts/prep-dotmap.mjs`. Each dot is `[x, y, countryCode]`. Real point sets, such as the 357 Norwegian municipalities, come from public APIs (Kartverket's kommuneinfo API) and are passed with `--points`.

Every dot's state is a function of time, so a single loop can draw several effects:

- **Ripple reveal:** a wave front at radius `R(t)` lights dots as it passes. The radius uses a spring, and the wave's brightness uses a linear envelope. Ramp the wave in from 0, otherwise frame 0 shows a halo and the loop seam breaks.
- **Country formation:** dots outside the countries shrink to 0. A per-dot start delay, by distance from a focus point, makes the shape assemble.
- **Quiet mode:** dim the base map so overlaid points, such as municipalities, read clearly.
- **Unify:** points move from varied colours to one colour with a staggered start. In the source film this said "different practice → same checklist".
- **Implode:** to end, spring every dot to the centre (heavy) and fade it. That finishes on the start dot.
- **Keep it alive.** During a hold, let a slow sine swell roll through the field (as in the template intro), so the frame never freezes.

```js
const R = 1500 * S2.spring((t - 0.1) * 0.5, S2.SPRING.heavy);
for (const d of DOTS) {
  const dd = d.distToCentre - R;
  const wave = Math.exp(-((dd / 58) ** 2)) * S2.prog(t, 0.08, 0.22) * (1 - S2.prog(t, 1.3, 1.9));
  let r = 1.5 * S2.clamp(-dd / 90) + 4.4 * wave;
  let col = S2.mix(DIM, S2.C.accent, S2.clamp(wave * 1.5));
  const f = S2.spring(t - 3.7 - d.distToFocus / 2600, S2.SPRING.type);   // staggered by distance
  if (!d.code) r = S2.lerp(r, 0, f); else col = S2.mix(col, d.code === 'NO' ? S2.C.ink : OTHER, f);
  const [sx, sy] = toScreen(cm, d.x, d.y);
  const rr = r * Math.min(cm.z, 40);
  if (rr < 0.15 || sx < -rr || sx > S2.WIDTH + rr || sy < -rr || sy > S2.HEIGHT + rr) continue;
  ctx.fillStyle = S2.rgb(col); ctx.beginPath(); ctx.arc(sx, sy, rr, 0, 6.2832); ctx.fill();
}
```

- **Marker:** draw a filled circle with three open rings that expand and fade (`phase = ((t - start) * 0.7 + k / 3) % 1`, linear because it repeats). Skip glows (`shadowBlur`).
- **Leader label:**
  - Draw a line from the point at an angle, then a horizontal run. Its drawn length is `S2.spring(t - a, S2.SPRING.ui)`. End the line on an open circle.
  - Reveal the text with a mask once the line has passed halfway.
  - Make the run longer than the text, so the text does not cover the point.
- **Arc between places:** draw a quadratic Bézier with its control point above the midpoint. Sample 90 points and draw the first `90 * S2.spring(t - a, S2.SPRING.heavy)`. Put a small head dot on the tip while it is still drawing.

## 3. Transitions

- **Circle reveal (dive into a point):**
  - On the canvas, draw an accent disc growing from the point: radius `Math.hypot(S2.WIDTH, S2.HEIGHT) * S2.spring(t - a, S2.SPRING.heavy)`.
  - On the next scene's DOM layer, set `clip-path: circle(r2 at x y)`, with `r2` the same spring started 0.06 s later.
  - The gap between them reads as a coloured ring.
- **Circle close (back to the map):** the same in reverse (`1 - spring`). Add a 3 px accent ring `div` that follows the clip radius.
- **Bar wipe:**
  - A skewed accent bar (`translateX(bx) skewX(-14deg)`) sweeps across the screen: `bx = S2.lerp(-300, S2.WIDTH + 300, S2.spring((t - a) * 1.2, S2.SPRING.type))`, about 0.5 s.
  - The outgoing layer gets `clip-path: inset(0 0 0 ${bx + barWidth/2}px)`, so it disappears behind the bar.
- **One shape that never cuts:**
  - One container changes size, corner radius and fill from state to state (`clip-path: inset(... round r)` driven by `S2.track`). Its content swaps behind it.
  - A cursor or a beat drives each change.
  - The template outro does this: a dot becomes the CTA pill and collapses back into the loop dot.
- **Text exits:** `reveal(el, t, tin, tout)` with `tout` at least 0.6 s before the scene's end. A masked line is hidden about 0.25 s after its exit starts, and the last line exits last. Check the boundary frame for leftovers.
- **Loop seam:**
  - The film starts on one accent dot at the centre and ends on the same dot at the same radius. Fade out the HUD at the end, and fade it in after about 2 s.
  - Check with `scripts/seam.sh`.
  - Avoid anything that differs between the last and first frame, such as timecodes and progress bars. If they must stay, crop them out of the check.

## 4. Isometric block field

A 28 × 16 field shows 448 units, which in the source film were GPUs. A sine wave from an origin cell drives height, and the wave crest turns accent-coloured, so the field reads as "computing". Build-up: cells pop in on a UI spring, staggered by `(i + j)`.

```js
const CA = size * Math.cos(Math.PI / 6), CB = size / 2;   // iso projection
for (let s = 0; s <= GX + GY - 2; s++) for (let i = Math.max(0, s - GY + 1); i <= Math.min(GX - 1, s); i++) {
  const j = s - i;                                              // draw back to front
  const ap = S2.spring(t - appear - s * 0.016, S2.SPRING.ui);   // tiny overshoot = a pop
  if (ap <= 0) continue;
  const wv = Math.sin(Math.hypot(i - 21, j - 3) * 0.42 - t * 3.1);
  const h = (8 + (10 + 52 * (0.5 + 0.5 * wv)) * energy) * ap;
  const hot = S2.clamp((wv - 0.86) / 0.14) * energy;           // crest -> accent colour
  cube(ctx, cx + (i - j) * CA, cy + (i + j) * CB + CB, CA * 0.84, CB * 0.84, h, hot);
}
// cube(): three polygons (left face, right face, top), lightest on top.
```

`energy` (0–1, a spring) lets the field rest and then compute when a pulse arrives, for example from a ConnectorLine diagram "question → model → answer". The wave keeps moving while the field rests, so the frame is never dead.

## 5. Rebuilt product UI

Rebuild the product screen in HTML from a screenshot rather than screen-recording it. A rebuild stays sharp at any zoom, the timing is exact, and the text can be made large.

- **Keep the product's look inside a browser-like frame:** its own font, colours and icons, with the address bar showing the real domain. Put the brand's caption outside the frame.
- **Use real names.** Copy model names, menu items and labels from the screenshot. Invented labels give a fake away first.
- **Animate the camera on the frame.**
  - Apply `transform: translate(...) scale(k)` to the frame, with `k` from `S2.track` over the framings.
  - Measure the text you want readable with `getBoundingClientRect()` (as done in `ready()`) and pick `k` so it lands at 40 px or more on the stage.
  - Never put `will-change: transform` on the frame or anything inside it. Chrome then rasterizes it once at the starting scale and the zoomed text comes out blurry (tested).
- **Typing:** `text.slice(0, Math.floor(S2.prog(t, a, b) * text.length))` plus a caret that blinks on `Math.floor(t * 2) % 2`.
- **Streaming answer:** split into words and reveal `n = floor(prog * words.length)` of them. Show a short "thinking" pulse first.
- **Cursor:** an absolutely positioned SVG arrow driven by `S2.track` over element centres. It is one spring per move, so a cursor that changes its mind stays smooth:
  ```js
  const CUR = [[0, { x: 1500, y: 900 }], [1.2, { x: 860, y: 412 }], [2.6, { x: 1210, y: 640 }]];   // [start, target centre]
  const cx = S2.track(lt, CUR.map(([t, p]) => [t, p.x]), S2.SPRING.ui);
  const cy = S2.track(lt, CUR.map(([t, p]) => [t, p.y]), S2.SPRING.ui);
  ```
- **Click:** a dip and return, `1 - 0.04 * (S2.spring(lt - tc, S2.SPRING.ui) - S2.spring(lt - tc - 0.1, S2.SPRING.ui))` as the button's scale.
- **Dropdowns and hover states:** toggle classes based on `t`, never on events.
- **Morphing containers:** when a card or button changes size, the text inside enters after the morph starts and leaves before the next one.
- **Keep answers short:** about 300 characters or less, so a single framing holds them.

## 6. Text, counters, cards

- **`reveal()`:** each `.line` masks its `span`. Stagger lines by 0.09 s, and give a punchline its own beat with `stagger: 0.7`.
- **Counters:** `Math.round(448 * S2.spring((t - a) * 0.6, S2.SPRING.type))` with `font-variant-numeric: tabular-nums`, so digits do not jitter. Land the final number on a downbeat (`S2.bar(n)`).
- **Stat rows:** big value, short label, a thin rule above. Stagger the springs by 0.18 s.
- **Cards:**
  - Use white or light surfaces on the dark stage, with the brand's radius. Bring them in with a mask, a wipe or a morph, and keep `rise()` for the occasional block.
  - Check rows tick one by one about 1.2 s apart, each with a source line under it (for example "Forskrift § 3 a").
  - A warning row then resolves to ✓ when the missing piece arrives.
- **Process line:** a ConnectorLine (a line with open circles, the current one filled) across a multi-scene case, for example Application → AI agent → Caseworker → Decision. Its fill is `S2.track` over the node times.
- **Fictional content:** a persistent badge "Concept · fictional example" on every fictional case scene.

## 7. Photos and footage

- **Photo:**
  - `object-fit: cover` with a Ken Burns drift `scale(lerp(1.04, 1.15, prog(...)))`. This is linear on purpose: a drift never arrives anywhere.
  - A `mix-blend-mode: color` tint layer in a brand colour at about 0.3.
  - A gradient from the text side, so copy sits on calm pixels. This is a scrim on a photo, not a gradient on UI.
  - Downscale camera originals first (`sips -Z 2600`) so they decode quickly.
- **Footage:** transcode to constant frame rate and all-intra, at the film's frame rate, so every seek is exact and fast:

  ```bash
  ffmpeg -i raw.mp4 -ss 12 -t 6 -an -r 60 -vf scale=1920:-2 -c:v libx264 -g 1 -crf 18 -pix_fmt yuv420p media/clip.mp4
  ```

  Then seek per frame and return the promise. `render.mjs` waits for it:

  ```js
  init(root) { vid = S2.html(`<video src="media/clip.mp4" muted playsinline preload="auto" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"></video>`); root.append(vid); },
  render(t, lt) {
    const target = Math.min(lt, vid.duration - 0.04);
    if (Math.abs(vid.currentTime - target) < 0.001) return;
    return new Promise((r) => { vid.addEventListener('seeked', () => requestAnimationFrame(() => r()), { once: true }); vid.currentTime = target; });
  },
  ```

  Source footage shot at 25 or 30 fps repeats frames at 60 fps. That is fine for slow shots. For fast ones, say so, or interpolate (`-vf minterpolate=fps=60`) and check the strip for artefacts.
- **Codec:** H.264 in `<video>` needs the installed Google Chrome. Playwright's own Chromium lacks the codec, so with it, transcode clips to VP9 WebM (`-c:v libvpx-vp9`).
- **Burned-in text:** clips with old logos or burned-in text can only be used in the parts without them. Find those parts with `scripts/sheet.sh clip.mp4 2`.

## 8. Persistent HUD: logo and chapter line

A scene spanning `[0, DURATION]` holds the brand logo top-left and a chapter indicator. The indicator is a ConnectorLine with one node per chapter:

- the current node is filled with the accent;
- past nodes are filled with the line colour;
- a fill bar runs between them.

People who arrive mid-loop see where they are.

Place the indicator under the text column (bottom-left), not in the bottom centre, where maps and pictures tend to sit. Hide the whole HUD for the end card and bring it back after the opening beat, with `S2.inOut` on its opacity.

## 9. Real output from an API

When the film shows a product answering:

1. Put the strings in constants at the top of the scene file, marked `// PLACEHOLDER — replace with real output before final render`.
2. Write `fetch-outputs.mjs`.
   - It reads `API_KEY` from `.env` without printing it, calls the product API with a fixed prompt, and saves to `data/outputs/<name>.json`.
   - For an agent, put the rules (the law text, guidelines) in the system prompt. Ask for short JSON: labels of 6 words at most, a status, and a source.
3. Paste the results into the constants. Trim only for length, and keep the model's wording.
4. Render again and tell the user which strings are real.
