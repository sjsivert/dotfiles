# Motion recipes

Tested patterns from a real 92-second film. Every snippet assumes the template's kit (`S2.prog`, `S2.ease`, `S2.lerp`, `S2.mix`, `S2.rgb`, `S2.C`) and runs inside a scene's `render(t, lt, ctx)`. Copy what you need and adapt it.

## Contents

1. [Camera over a world space](#1-camera-over-a-world-space)
2. [Dot-grid maps, markers, labels, arcs](#2-dot-grid-maps-markers-labels-arcs)
3. [Transitions](#3-transitions)
4. [Isometric block field](#4-isometric-block-field)
5. [Rebuilt product UI](#5-rebuilt-product-ui)
6. [Text, counters, cards](#6-text-counters-cards)
7. [Photos and footage](#7-photos-and-footage)
8. [Persistent HUD: logo and chapter line](#8-persistent-hud-logo-and-chapter-line)
9. [Real output from an API](#9-real-output-from-an-api)

## 1. Camera over a world space

Lay content out in a fixed "world" (for example 1920×1080 map space). Then move a camera `{x, y, z}` over it, where `x, y` is the world point at the centre of the screen and `z` is the zoom. Put the keyframes in one function so that every scene sharing the world agrees on where the camera is.

```js
const lerpCam = (a, b, k) => ({ x: S2.lerp(a.x, b.x, k), y: S2.lerp(a.y, b.y, k), z: S2.lerp(a.z, b.z, k) });
const toScreen = (cm, x, y) => [(x - cm.x) * cm.z + S2.WIDTH / 2, (y - cm.y) * cm.z + S2.HEIGHT / 2];
function cam(t) {
  const k = S2.ease.inOutCubic(S2.prog(t, 3.9, 5.7));
  const c = lerpCam(FULL, NORWAY, k);
  if (t < 8.2) return c;
  // "Dive": move the centre onto a point while zoom grows exponentially.
  const m = S2.ease.inOutCubic(S2.prog(t, 8.2, 8.75));
  return { x: S2.lerp(c.x, P.x, m), y: S2.lerp(c.y, P.y, m), z: S2.lerp(c.z, 16, S2.ease.inExpo(S2.prog(t, 8.2, 8.8))) };
}
```

- **Frame the text column.** Choose framings so the subject sits on the side opposite the text. Check the framing against the HUD at both the widest and the tightest zoom.
- **Scale radii with zoom.** A radius of `r * Math.min(cm.z, 40)` makes dots grow into big discs during a dive, which reads as flying in.

## 2. Dot-grid maps, markers, labels, arcs

Generate the grid once with `scripts/prep-dotmap.mjs`. Each dot is `[x, y, countryCode]`. Real point sets, such as the 357 Norwegian municipalities, come from public APIs (Kartverket's kommuneinfo API) and are passed with `--points`.

Every dot's state is a function of time, so a single loop can draw several effects:

- **Ripple reveal:** a wave front at radius `R(t)` lights dots as it passes. Ramp the wave in from 0, otherwise frame 0 shows a halo and the loop seam breaks.
- **Country formation:** dots outside the countries shrink to 0. A per-dot delay, by distance from a focus point, makes the shape assemble.
- **Quiet mode:** dim the base map so overlaid points, such as municipalities, read clearly.
- **Unify:** points move from varied colours to one colour with a staggered delay. In the source film this said "different practice → same checklist".
- **Implode:** to end, move every dot to the centre with `inExpo` and fade it. That finishes on the start dot.

```js
for (const d of DOTS) {
  const dd = d.distToCentre - R;
  const wave = Math.exp(-((dd / 58) ** 2)) * S2.prog(t, 0.08, 0.22) * (1 - S2.prog(t, 1.3, 1.9));
  let r = 1.5 * S2.clamp(-dd / 90) + 4.4 * wave;
  let col = S2.mix(DIM, S2.C.accent, S2.clamp(wave * 1.5));
  const f = S2.ease.inOutCubic(S2.prog(t, 3.7 + d.distToFocus / 2600, 4.5 + d.distToFocus / 2600));
  if (!d.code) r = S2.lerp(r, 0, f); else col = S2.mix(col, d.code === 'NO' ? S2.C.ink : OTHER, f);
  const [sx, sy] = toScreen(cm, d.x, d.y);
  const rr = r * Math.min(cm.z, 40);
  if (rr < 0.15 || sx < -rr || sx > S2.WIDTH + rr || sy < -rr || sy > S2.HEIGHT + rr) continue;
  ctx.fillStyle = S2.rgb(col); ctx.beginPath(); ctx.arc(sx, sy, rr, 0, 6.2832); ctx.fill();
}
```

- **Marker:** draw a filled circle with three open rings that expand and fade (`phase = ((t - start) * 0.7 + k / 3) % 1`). Skip `shadowBlur` glows if the brand forbids shadows.
- **Leader label:** draw a line from the point at an angle, then a horizontal run. Grow the drawn length with `t`, end it on an open circle, and fade the text in once the line has passed halfway. Make the run longer than the text, so the text does not cover the point.
- **Arc between places:** draw a quadratic Bézier with its control point above the midpoint. Sample 90 points and draw the first `N * progress`. Put a small head dot on the tip while it is still drawing.

## 3. Transitions

- **Circle reveal (dive into a point):**
  - On the canvas, draw an accent disc growing from the point, with `inOutExpo`.
  - On the next scene's DOM layer, set `clip-path: circle(r2 at x y)`, with `r2` lagging just behind the disc's radius.
  - The gap between them reads as a coloured ring.
- **Circle close (back to the map):** the same in reverse. Add a 3 px accent ring `div` that follows the clip radius.
- **Bar wipe:**
  - A skewed accent bar (`translateX(bx) skewX(-14deg)`) sweeps across the screen in about 0.6 s.
  - The outgoing layer gets `clip-path: inset(0 0 0 ${bx + barWidth/2}px)`, so it disappears behind the bar.
- **Text exits:** `reveal(el, t, tin, tout)` with `tout` about 0.3–0.5 s before the scene's end. The last line exits last, so check the boundary frame for leftovers.
- **Loop seam:**
  - The film starts on one accent dot at the centre and ends by drawing the same dot at the same radius. Fade out the HUD at the end, and fade it in after about 2 s.
  - Check with `scripts/seam.sh`.
  - Avoid anything that differs between the last and first frame, such as timecodes and progress bars. If they must stay, crop them out of the check.

## 4. Isometric block field

A 28 × 16 field shows 448 units, which in the source film were GPUs. A sine wave from an origin cell drives height, and the wave crest turns accent-coloured, so the field reads as "computing". Build-up: cells pop in with `outBack`, staggered by `(i + j)`.

```js
const CA = size * Math.cos(Math.PI / 6), CB = size / 2;   // iso projection
for (let s = 0; s <= GX + GY - 2; s++) for (let i = Math.max(0, s - GY + 1); i <= Math.min(GX - 1, s); i++) {
  const j = s - i;                                              // draw back to front
  const ap = S2.ease.outBack(S2.prog(t, appear + s * 0.016, appear + 0.55 + s * 0.016));
  if (ap <= 0) continue;
  const wv = Math.sin(Math.hypot(i - 21, j - 3) * 0.42 - t * 3.1);
  const h = (8 + (10 + 52 * (0.5 + 0.5 * wv)) * energy) * ap;
  const hot = S2.clamp((wv - 0.86) / 0.14) * energy;           // crest -> accent colour
  cube(ctx, cx + (i - j) * CA, cy + (i + j) * CB + CB, CA * 0.84, CB * 0.84, h, hot);
}
// cube(): three polygons (left face, right face, top), lightest on top.
```

`energy` (0–1) lets the field rest and then compute when a pulse arrives, for example from a ConnectorLine diagram "question → model → answer".

## 5. Rebuilt product UI

Rebuild the product screen in HTML from a screenshot rather than screen-recording it. A rebuild stays sharp at any zoom, the timing is exact, and the text can be made large.

- **Keep the product's look inside a browser-like frame:** its own font, colours and icons, with the address bar showing the real domain. Put the brand's caption outside the frame.
- **Use real names.** Copy model names, menu items and labels from the screenshot. Invented labels give a fake away first.
- **Animate the camera on the frame.** Apply `transform: translate(...) scale(k)` to the frame. Measure the text you want readable with `getBoundingClientRect()` (as done in `ready()`) and pick `k` so it lands at 40 px or more on the stage.
- **Typing:** `text.slice(0, Math.floor(prog(t, a, b) * text.length))` plus a caret that blinks on `Math.floor(t * 2) % 2`.
- **Streaming answer:** split into words and reveal `n = floor(prog * words.length)` of them. Show a short "thinking" pulse first.
- **Cursor and click:** an absolutely positioned SVG arrow moving between element centres with `inOutCubic`. On "click", give the button a brief scale dip of 0.96.
- **Dropdowns and hover states:** toggle classes based on `t`, never on events.
- **Keep answers short:** about 300 characters or less, so a single framing holds them.

## 6. Text, counters, cards

- **`reveal()`:** each `.line` masks its `span`. Stagger lines by 0.1 s, and give a punchline its own beat with `stagger: 0.7`.
- **Counters:** `Math.round(448 * S2.ease.outExpo(S2.prog(t, a, a + 1.5)))` with `font-variant-numeric: tabular-nums`, so digits do not jitter.
- **Stat rows:** big value, short label, a thin rule above. Stagger by 0.18 s.
- **Cards:** white or light surfaces on the dark stage, using the brand's radius. Check rows tick one by one about 1.2 s apart, each with a source line under it (for example "Forskrift § 3 a"). A warning row then resolves to ✓ when the missing piece arrives.
- **Process line:** a ConnectorLine (a line with open circles, the current one filled) across a multi-scene case, for example Application → AI agent → Caseworker → Decision. Its fill advances with `t`.
- **Fictional content:** a persistent badge "Concept · fictional example" on every fictional case scene.

## 7. Photos and footage

- **Photo:**
  - `object-fit: cover` with Ken Burns `scale(lerp(1.04, 1.15, prog(...)))`.
  - A `mix-blend-mode: color` tint layer in a brand colour at about 0.3.
  - A gradient from the text side, so copy sits on calm pixels.
  - Downscale camera originals first (`sips -Z 2600`) so they decode quickly.
- **Footage:** transcode to constant frame rate and all-intra, so every seek is exact and fast:

  ```bash
  ffmpeg -i raw.mp4 -ss 12 -t 6 -an -r 30 -vf scale=1920:-2 -c:v libx264 -g 1 -crf 18 -pix_fmt yuv420p media/clip.mp4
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

- **Codec:** H.264 in `<video>` needs the installed Google Chrome. Playwright's own Chromium lacks the codec, so with it, transcode clips to VP9 WebM (`-c:v libvpx-vp9`).
- **Burned-in text:** clips with old logos or burned-in text can only be used in the parts without them. Find those parts with `scripts/sheet.sh clip.mp4 2`.

## 8. Persistent HUD: logo and chapter line

A scene spanning `[0, DURATION]` holds the brand logo top-left and a chapter indicator. The indicator is a ConnectorLine with one node per chapter: the current node is filled with the accent, past nodes with the line colour, and a fill bar runs between them. People who arrive mid-loop see where they are.

Place the indicator under the text column (bottom-left), not in the bottom centre, where maps and pictures tend to sit. Fade the whole HUD out for the end card and in again after the opening beat.

## 9. Real output from an API

When the film shows a product answering:

1. Put the strings in constants at the top of the scene file, marked `// PLACEHOLDER — replace with real output before final render`.
2. Write `fetch-outputs.mjs`. It reads `API_KEY` from `.env` without printing it, calls the product API with a fixed prompt, and saves to `data/outputs/<name>.json`. For an agent, put the rules (the law text, guidelines) in the system prompt and ask for short JSON: labels of 6 words at most, a status, and a source.
3. Paste the results into the constants. Trim only for length, and keep the model's wording.
4. Render again and tell the user which strings are real.
