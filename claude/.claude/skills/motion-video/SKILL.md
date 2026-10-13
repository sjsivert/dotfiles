---
name: motion-video
description: Make motion-graphics videos by writing the animation as code (HTML, CSS, Canvas, SVG) and rendering it frame by frame to MP4 with headless Chrome and ffmpeg. No video-generation model and no framework license. Use it for explainer films, product and UI demos, booth or info-screen loops, launch clips, animated maps and data, and showreels. Also use it when the user wants to turn brand assets, screenshots, photos or footage into a video, or asks for "motion design", "animation", "a film for the screen", "a looping video for our stand", or Norwegian "video", "film", "animasjon", "infoskjerm", "standvideo", even if they never say "motion graphics".
---

# Motion video from code

Claude writes the film as a web page where every frame is a pure function of time: `renderAt(t)`. Headless Chrome screenshots each frame and ffmpeg encodes the frames to H.264. Each change ("slow the second scene", "swap the headline", "use our brand colours") is a code edit and a re-render that takes minutes. The approach suits typography, maps, data, rebuilt product UI and brand graphics, and it mixes in photos and footage.

It is the wrong tool for photorealistic generated footage (use a video model) and for cutting long live-action material (use an editor).

## Workflow

Follow these steps in order. Each one exists because skipping it caused rework.

### 1. Pin down the brief

Find out where the film plays, because that sets most of the format:

| | Booth or info-screen loop | Social or web clip |
|---|---|---|
| Sound | none | — |
| Length | 60–90 s | 15–60 s |
| Seam | seamless | — |
| Text | big, read from 3–5 m | — |
| Fonts and burned-in captions | — | needed |

Also get aspect ratio, resolution, deadline, language and audience. Ask only for what you cannot infer.

For a booth or screen, read `references/booth-loops.md`.

### 2. Gather the truth before drawing anything

On-screen text is a public statement by the client, so check it.

- **Research facts with sources.** Use parallel subagents when the topic is broad. Write the facts to `docs/research.md` with URLs.
- **Flag claims in the brief that sources do not support,** and propose safer wording. Real examples:
  - "Europe's most powerful supercomputer" was false.
  - "we have a new mandate" was not yet decided.
  - "the AI processes the application" needed to become "the AI prepares, the caseworker decides". Public-sector rules (GDPR art. 22, AI Act art. 14) require that.
- **Find the brand system** (tokens, fonts, logos, rules such as one sender or allowed weights) and copy the real assets into the project. Never redraw a logo.
- **Inventory the footage.** Use `ffprobe` for format and frame rate. Make a contact sheet of each clip (`scripts/sheet.sh clip.mp4`) so you can see what it contains. Footage often has burned-in text or old logos, and that limits which parts you can use.

### 3. Storyboard as a table

Write a table of seconds, scene, exact on-screen text and visual. Save it to `docs/plan.md`.

- **Reading time:** about 1 s per 2–3 words, plus 1.5 s, and at least 3 s per card.
- **Feedback:** Show the user the storyboard. Changes cost the least at this stage.

### 4. Make a short style test first

Build 10–15 s in the intended look and render it before you build the whole film. People react to pixels far better than to prose. In the project this skill comes from, the user saw the test, said "I love the direction", and then supplied the design system and the key message. That reshaped the storyboard cheaply.

### 5. Scaffold from the template

```bash
cp -R ~/.claude/skills/motion-video/assets/template ./video && cd video && npm install
open index.html            # live preview in Chrome
```

The template renders with the installed Google Chrome. If Chrome is missing, run `npx playwright install chromium`. ffmpeg is also needed (`brew install ffmpeg`).

| File | Holds |
|---|---|
| `index.html` | Stage (default 1920×1080), canvas layer, DOM layer, base type scale. Script order: kit → timeline → scenes → main. |
| `src/kit.js` | Brand tokens (`S2.TOKENS`, copied into CSS variables), easing, `prog`, `lerp`, colour `mix`, seeded `rand`, `reveal()` text masks, `rise()` block fades, `html()`, the scene registry. |
| `src/timeline.js` | Every scene's window in seconds, plus `DURATION` and `FPS`. Retime the film here, in one place. |
| `src/main.js` | Mounts scenes, clears the canvas per frame, and exposes `renderAt`, `DURATION` and `READY` (fonts and images loaded). Also the preview controls. |
| `scenes/*.js` | One file per scene, registered with `S2.scene({...})`. |
| `render.mjs` | Stills, ranges and the full render. |

The scene contract:

```js
S2.scene({
  id: 'problem', start: S2.T.problem[0], end: S2.T.problem[1],
  pre: 0.2, post: 0,          // seconds the scene stays mounted outside its window, for overlaps
  init(root) { /* build DOM once into root; inject scene CSS as a <style> here */ },
  render(t, lt, ctx) { /* t = film time, lt = t - start, ctx = shared canvas 2D context */ },
});
```

A persistent element, such as a logo or a chapter indicator, is just a scene that spans the whole film.

### 6. Build the scenes

Determinism is what makes rendering possible. `renderAt(t)` must give the same pixels for the same `t`, in any order, so that each frame can be rendered on its own. That rules out:

- `Math.random`: use `S2.rand(seed)`.
- `Date.now()` and timers.
- CSS transitions and animations.
- `requestAnimationFrame` inside scenes.
- State carried from the previous frame.

Every visual property must be computed from `t`.

Layout and legibility:

- **One text column and one visual.** Text on the left and the picture on the right reads well at a distance, and it keeps maps and UI from colliding with copy.
- **Reserve fixed zones** for the logo and any HUD, and keep scenes out of them.
- **Size text for the screen.** On a 1080p booth screen, text that people must read from 3–5 m needs about 90 px or more, and headlines 104–150 px. UI and detail text around 34 px reads only up close. Say so to the user instead of pretending otherwise.
- **Explain jargon once, in plain words,** the first time it appears.
- **Show the real product UI, rebuilt in HTML** from a screenshot. Keep the product's own look inside a frame. Zoom the camera, using a CSS transform on the frame, so the UI text lands at 40 px or more on the stage.

Recipes for dot maps, camera moves, wipes, the isometric field, typing and streaming text, counters, footage and loop seams are in `references/patterns.md`. Read it before building scenes of those kinds.

For a dot map, copy `scripts/prep-dotmap.mjs` into the project and run it. It builds `data/map.js` from world-atlas country shapes, named places and optional point sets.

### 7. Review with stills, because you cannot watch video

You only see rendered frames, so make reviewing them cheap:

```bash
node render.mjs --stills 4,8.5,12,15.9 --dir out/stills-a   # PNG per time
~/.claude/skills/motion-video/scripts/sheet.sh out/stills-a        # contact sheet -> out/stills-a/contact.png
```

Look at the contact sheet, fix, and repeat. Check three kinds of moment:

- **Inside a scene,** when its content is fully on screen.
- **At every scene boundary:** a few frames either side. This catches text left hanging from the previous scene, empty gaps and overlapping layers.
- **The loop seam:** `scripts/seam.sh` renders the first and last frame and compares them. `PSNR inf` means they are identical. A HUD whose timecode or progress differs is expected, so crop it away with `--crop`.

Use fresh-eyes subagents for a second look after many iterations, because after a while you stop seeing problems.

### 8. Build big films in parallel

Scenes are independent files, so a large film can be split:

- **Fork subagents with your context,** one per UI-heavy scene file. Each one renders its own stills into its own `--dir`.
- **The main session owns the shared files** (`kit.js`, `main.js`, `index.html`, `timeline.js`) and the map and footage scenes.
- **Tell running forks immediately** when shared layout changes, for example "HUD moved bottom-left; keep x < 860, y > 940 free". Content corrections need the same, and a fork that has already finished must be resumed so the fix is applied.

### 9. Use real content, not invented product output

If the film shows a product answering, use real output from that product.

- **Until then:** keep the strings as constants marked `// PLACEHOLDER — replace with real output before final render` at the top of the scene file.
- **To fetch the real output:** write a small script that calls the product's API. Read the key from `.env`, never print it, and add `.env` to `.gitignore`.
- **Fictional cases:** label them on screen, for example "Konsept · fiktivt eksempel", and use obviously fictional names.

### 10. Render and deliver

```bash
node render.mjs --out out/film-v1.mp4                          # H.264 yuv420p, no audio, faststart
node render.mjs --out out/part.mp4 --from 30 --to 45           # just a range, for quick review
~/.claude/skills/motion-video/scripts/sheet.sh out/film-v1.mp4 4    # overview: one frame every 4 s
ffmpeg -stream_loop 19 -i out/film-v1.mp4 -c copy out/film-v1-loop.mp4   # long file so TVs do not black-flash between plays
```

Rendering speed: 1080p30 renders at about 10 frames per second on an M-series Mac, so 90 s takes about 4 min. `--scale 2` renders 4K from the 1080p stage, at roughly 4× the time.

Open the result for the user (`open out/film-v1.mp4`). Then tell them three things:

- that you reviewed stills, not motion, so they should watch for pacing;
- what is still a placeholder;
- what needs their confirmation.

### 11. Leave a handoff

Write `HANDOFF.md` at the project root so a fresh agent can continue. It should contain:

- the original brief, quoted;
- everything the user said;
- the facts with sources;
- claims to avoid;
- the brand rules;
- the architecture and commands;
- the placeholders;
- the open items, in priority order.

## Pitfalls already paid for

- **Shell expansion:** zsh reads `"$s[0]"` inside an unquoted heredoc as an array index. Use `${s}` or `printf`.
- **Text masks:** A `reveal()` offset that is too small lets accent marks (Å, É) peek above the mask before the line slides in. The kit uses 145 %.
- **Fonts:** They must be loaded before the first rendered frame. `READY` loads every weight you use, so add new weights to `S2.FONTS`. Canvas text needs explicit `document.fonts.load`.
- **Maps:** A map framing that looks fine alone can run into the HUD or the copy. Check the map at its widest and narrowest camera.
- **Exit timing:** When a text block exits close to a scene boundary, its last line can still be visible in the next scene. End exits about 0.3 s before the boundary.
- **Footage:** Transcode clips to constant frame rate and all-intra (`-g 1`) before use, and seek them per frame. A scene's `render` may return a promise, and the renderer waits for it. H.264 in `<video>` needs the installed Google Chrome. Recipe in `references/patterns.md` §7.

## Files in this skill

| Path | What |
|---|---|
| `assets/template/` | Project scaffold: `index.html`, `src/kit.js`, `src/timeline.js`, `src/main.js`, two example scenes, `render.mjs`, Inter font |
| `scripts/sheet.sh` | Contact sheet from a stills folder or from a video (one frame every N s) |
| `scripts/seam.sh` | Renders the first and last frame and reports PSNR (`inf` = seamless) |
| `scripts/prep-dotmap.mjs` | Dot-grid map data from world-atlas, with places and point sets projected in |
| `references/patterns.md` | Motion recipes: camera, maps, transitions, isometric field, rebuilt UI, counters, footage, HUD, real API output |
| `references/booth-loops.md` | Format, legibility and logistics for screens on stands and in lobbies |
