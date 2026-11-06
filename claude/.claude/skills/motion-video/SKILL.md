---
name: motion-video
disable-model-invocation: true
description: Make motion-graphics videos by writing the animation as code (HTML, CSS, Canvas, SVG) and rendering it frame by frame to MP4 with headless Chrome and ffmpeg, with music from ElevenLabs or synthesized in code. No video-generation model and no framework license. Use it for explainer films, product and UI demos, booth or info-screen loops, launch clips and product ads, animated maps and data, and showreels. Also use it when the user wants to turn brand assets, screenshots, photos or footage into a video, or asks for "motion design", "animation", "a film for the screen", "a looping video for our stand", or Norwegian "video", "film", "animasjon", "infoskjerm", "standvideo", even if they never say "motion graphics".
---

# Motion video from code

Claude writes the film as a web page where every frame is a pure function of time: `renderAt(t)`. Headless Chrome screenshots each frame and ffmpeg encodes the frames to H.264. Each change ("slow the second scene", "swap the headline", "use our brand colours") is a code edit and a re-render that takes minutes. The approach suits typography, maps, data, rebuilt product UI and brand graphics, and it mixes in photos and footage.

It is the wrong tool for photorealistic generated footage (use a video model) and for cutting long live-action material (use an editor).

The prompt is the smallest part of a good film. Most of the quality comes from the system around it:

- house rules that ban the generated look;
- a reference to take the style from;
- springs instead of easing curves;
- a beat grid;
- critique rounds on rendered frames.

That system is this skill. A first render that looks mid is normal, and iterating is the method.

## Workflow

Follow these steps in order. Each one exists because skipping it caused rework.

### 1. Pin down the brief

Find out where the film plays, because that sets most of the format:

| | Booth or info-screen loop | Social or web clip |
|---|---|---|
| Sound | none | music and effects on a beat grid (`references/sound.md`) |
| Length | 60–90 s | 15–60 s |
| Seam | seamless | — |
| Text | big, read from 3–5 m | readable on a phone, 360 px wide |
| Captions | — | burned in, for viewers with the sound off |
| Frame rate | 60 fps | 60 fps |

Also get:

- aspect ratio and resolution;
- deadline;
- language and audience;
- **a reference:** a film, a frame or a folder of images they like;
- **music:** their own track, generated with ElevenLabs, or synthesized.

Ask only for what you cannot infer. For a booth or screen, read `references/booth-loops.md`.

### 2. Gather the truth before drawing anything

On-screen text is a public statement by the client, so check it.

- **Research facts with sources.** Use parallel subagents when the topic is broad. Write the facts to `docs/research.md` with URLs.
- **Flag claims in the brief that sources do not support,** and propose safer wording. Real examples:
  - "Europe's most powerful supercomputer" was false.
  - "we have a new mandate" was not yet decided.
  - "the AI processes the application" needed to become "the AI prepares, the caseworker decides". Public-sector rules (GDPR art. 22, AI Act art. 14) require that.
- **Find the brand system** (tokens, fonts, logos, rules such as one sender or allowed weights) and copy the real assets into the project. Never redraw a logo, and never invent a product screen.
- **Study the reference.** Without one, Claude falls back to its defaults; with one, it copies pacing, type and transitions.
  - Pull frames with `scripts/sheet.sh ref.mp4 0.5`, one every 0.5 s.
  - Write `docs/style_guide.md`: palette (hex), type (family, weight, spacing), shot lengths, transition types, camera moves, texture, and how text enters and exits.
  - Take the grammar, never the content, logos or characters. Show the style guide before you code.
- **Inventory the footage.** Use `ffprobe` for format and frame rate. Make a contact sheet of each clip (`scripts/sheet.sh clip.mp4`) so you can see what it contains. Footage often has burned-in text or old logos, and that limits which parts you can use.

### 3. Storyboard as a table

Write a table of seconds (bars, if there is music), scene, exact on-screen text, visual, and what keeps the frame alive. Save it to `docs/plan.md`.

- **Reading time:** about 1 s per 2–3 words, plus 1.5 s, and at least 3 s per card.
- **Rhythm:**
  - a hook in the first 2 s;
  - something always moves, even while text holds;
  - a new visual event every 3–5 s;
  - with music, cuts land on beats and big moments on downbeats.
- **Feedback:** show the user the storyboard. Changes cost the least at this stage.

### 4. Make a short style test first

Build 10–15 s in the intended look, run one critique round (step 7), and show it before you build the whole film. People react to pixels far better than to prose. In the project this skill comes from, the user saw the test, said "I love the direction", and then supplied the design system and the key message. That reshaped the storyboard cheaply.

### 5. Scaffold from the template

```bash
cp -R ~/.claude/skills/motion-video/assets/template ./video && cd video && npm install
open index.html            # live preview in Chrome
```

The template renders with the installed Google Chrome. If Chrome is missing, run `npx playwright install chromium`. ffmpeg is also needed (`brew install ffmpeg`), and `uv` is needed for beat measurement.

| File | Holds |
|---|---|
| `CLAUDE.md` | The house rules: render contract, springs, banned looks, sound, critique. Claude Code loads it in every session and subagent working in the folder, so keep it and add project rules to it. |
| `index.html` | Stage (default 1920×1080), canvas layer, DOM layer, base type scale. Script order: kit → (beats) → timeline → scenes → main. |
| `src/kit.js` | Brand tokens (`S2.TOKENS`, copied into CSS variables), springs (`spring`, `track`, `inOut`, `SPRING` presets), `prog`, `lerp`, colour `mix`, seeded `rand`, `reveal()` text masks, `rise()` block fades, `html()`, the scene registry. |
| `src/timeline.js` | The beat grid (`S2.beat(n)`, `S2.bar(n)`), every scene's window in seconds, `DURATION`, `FPS` (60). Retime the film here, in one place. |
| `src/main.js` | Mounts scenes, clears the canvas per frame, and exposes `renderAt`, `DURATION` and `READY` (fonts and images loaded). Also the preview controls. |
| `scenes/*.js` | One file per scene, registered with `S2.scene({...})`. The example outro shows one shape that never cuts: a dot becomes the CTA pill and collapses back into the loop dot. |
| `render.mjs` | Stills, strips, ranges, the full render with motion blur, and audio muxing. |

The scene contract:

```js
S2.scene({
  id: 'problem', start: S2.T.problem[0], end: S2.T.problem[1],
  pre: 0.2, post: 0,          // seconds the scene stays mounted outside its window, for overlaps
  init(root) { /* build DOM once into root; inject scene CSS as a <style> here */ },
  ready() { /* optional: measure DOM after fonts load */ },
  render(t, lt, ctx) { /* t = film time, lt = t - start, ctx = shared canvas 2D context */ },
});
```

A persistent element, such as a logo or a chapter indicator, is just a scene that spans the whole film.

### 6. Build the scenes

**Determinism** is what makes rendering possible. `renderAt(t)` must give the same pixels for the same `t`, in any order, so that each frame can be rendered on its own. That rules out:

- `Math.random`: use `S2.rand(seed)`.
- `Date.now()` and timers.
- CSS transitions and animations.
- `requestAnimationFrame` inside scenes.
- State carried from the previous frame.

Every visual property must be computed from `t`.

**Motion: springs, not easing curves.**

- Every move from A to B is `S2.spring(t - start, S2.SPRING.type | ui | heavy)`. Use a tiny overshoot on UI and none on type.
- A value with several targets, such as a camera, a cursor or a box that resizes, uses `S2.track()`, with one spring per change. Never restart a spring.
- `S2.prog()` is only for continuous things: typing, a wave front, a slow drift.
- `references/patterns.md` §0 has the presets and timing rules.

**Look: ban the defaults that make a film look generated.**

- Never use:
  - a centred title on a gradient;
  - everything fading in;
  - corner labels and frame borders;
  - glow on UI and gradients on UI;
  - generic particle bursts;
  - bouncy easing;
  - dead time.
- Use one display font, one UI font and one accent colour, unless the brand says otherwise.
- Bring things in with masks, wipes and morphing containers. Keep `rise()` for the occasional block.

**Layout and legibility:**

- **One text column and one visual.** Text on the left and the picture on the right reads well at a distance, and it keeps maps and UI from colliding with copy.
- **Reserve fixed zones** for the logo and any HUD, and keep scenes out of them.
- **Size text for the screen.** On a 1080p booth screen, text that people must read from 3–5 m needs about 90 px or more, and headlines 104–150 px. UI and detail text around 34 px reads only up close. Say so to the user instead of pretending otherwise.
- **Explain jargon once, in plain words,** the first time it appears.
- **Show the real product UI, rebuilt in HTML** from a screenshot.
  - Keep the product's own look inside a frame.
  - Zoom the camera, using a CSS transform on the frame, so the UI text lands at 40 px or more on the stage.
  - Never put `will-change: transform` on anything that gets scaled up, because the text comes out blurry.

Recipes for springs, dot maps, camera moves, wipes, morphs, the isometric field, cursors and typing, counters, footage and loop seams are in `references/patterns.md`. Read it before building scenes of those kinds.

For a dot map, copy `scripts/prep-dotmap.mjs` into the project and run it. It builds `data/map.js` from world-atlas country shapes, named places and optional point sets.

### 7. Review: stills, then critique rounds

You only see rendered frames, so make reviewing them cheap:

```bash
node render.mjs --stills 4,8.5,12,15.9 --dir out/review-1   # PNG per time
S=~/.claude/skills/motion-video/scripts
$S/sheet.sh out/review-1                                     # contact sheet
$S/sheet.sh --far 12 out/review-1                            # distance test: 1/12 ≈ 5 m from a 55″ screen
node render.mjs --strip 6.6 --dir out/review-1/strip-6.6     # 12 consecutive frames around a fast move
$S/seam.sh                                                   # loop seam: first vs last frame, PSNR inf = identical
```

Check four kinds of moment:

- **Inside a scene,** when its content is fully on screen.
- **At every scene boundary,** a few frames either side. This catches text left hanging from the previous scene, empty gaps and overlapping layers.
- **Every fast move** (wipe, dive, morph, counter), with a strip. This catches jumps, overlaps and text clipped by masks.
- **The loop seam.** A HUD whose timecode or progress differs is expected, so crop it away with `seam.sh --crop`.

Then run critique rounds as described in `references/critique.md`:

1. A fresh-eyes subagent, acting as a harsh motion director, scores hook, readability, motion, life, composition, brand, truth and loop or sound from 1 to 10.
2. It names the 3 worst problems with timestamps.
3. Fix them and log the round in `docs/review_log.md`.
4. Run at least 3 rounds before showing a version, until every score is 8 or higher.

The scores force a decision but do not prove anything. The user watching the moving film is the final review.

### 8. Build big films in parallel

Scenes are independent files, so a large film can be split:

- **Write `docs/style_guide.md` and the house rules first,** so every fork codes in the same style.
- **Fork subagents with your context,** one per UI-heavy scene file. Each one renders its own stills into its own `--dir`.
- **The main session owns the shared files** (`kit.js`, `main.js`, `index.html`, `timeline.js`) and the map and footage scenes.
- **Tell running forks immediately** when shared layout changes, for example "HUD moved bottom-left; keep x < 860, y > 940 free". Content corrections need the same, and a fork that has already finished must be resumed so the fix is applied.

### 9. Use real content, not invented product output

If the film shows a product answering, use real output from that product.

- **Until then:** keep the strings as constants marked `// PLACEHOLDER — replace with real output before final render` at the top of the scene file.
- **To fetch the real output:** write a small script that calls the product's API. Read the key from `.env`, never print it, and add `.env` to `.gitignore`.
- **Fictional cases:** label them on screen, for example "Konsept · fiktivt eksempel", and use obviously fictional names.

### 10. Sound (when the film has it)

Read `references/sound.md`. In short:

1. **Pick the tempo before the storyboard,** so the bars set the cuts.
2. **Make the music.**
   - First choice: the ElevenLabs CLI, `elevenlabs music compose --json '{…}'`. The documented flag form is broken in CLI 1.4.0.
   - Without a key: synthesize it with `scripts/synth.mjs music`.
3. **Measure the grid** with `scripts/beats.py` and load `data/beats.js`.
4. **Synthesize effects in code** from a cue list (`scripts/synth.mjs sfx`).
5. **Mix** to -14 LUFS with `scripts/mix.sh`.
6. **Mux** with `render.mjs --audio`.

Clear the music licence (which ElevenLabs plan covers an organisation) before publishing. You cannot hear the result, so ask the user to listen.

### 11. Render and deliver

```bash
node render.mjs --out out/film-v1.mp4                                 # preview quality: 60 fps, no blur
node render.mjs --out out/part.mp4 --from 30 --to 45                  # just a range, for quick review
node render.mjs --sub 4 --maxrate 12M --out out/film-v1.mp4           # final: motion blur, bitrate cap for TVs
node render.mjs --sub 4 --audio audio/mix.wav --out out/film-v1.mp4   # final with sound
~/.claude/skills/motion-video/scripts/sheet.sh out/film-v1.mp4 4      # overview: one frame every 4 s
ffmpeg -stream_loop 19 -i out/film-v1.mp4 -c copy out/film-v1-loop.mp4   # long file so TVs do not black-flash between plays
node render.mjs --stills 12.5 --dir out/poster                        # key frame; copy it to out/poster.png
```

**Rendering speed:**

- A real film renders at about 10 frames per second on an M-series Mac; the simple template manages about 20.
- So 90 s at 60 fps takes about 9 minutes, and `--sub 4` takes 4 times as long (about 35 minutes).
- Iterate with stills and ranges. Run `--sub 4` only for versions you deliver.
- `--sub N` blends N subframes over a 180° shutter (`--shutter` changes the angle). Fast moves get real motion blur, and still frames stay sharp.
- `--scale 2` renders 4K from the 1080p stage, at roughly 4× the time.

**Deliver:**

- the film;
- the loop file, for loops;
- `poster.png`;
- the contact sheet;
- `docs/review_log.md`.

Open the result for the user (`open out/film-v1.mp4`). Then tell them four things:

- that you reviewed stills, not motion, so they should watch for pacing;
- that you cannot hear, so they should listen to any sound;
- what is still a placeholder;
- what needs their confirmation, and what you would improve next.

### 12. Leave a handoff

Write `HANDOFF.md` at the project root so a fresh agent can continue. It should contain:

- the original brief, quoted;
- everything the user said;
- the facts with sources;
- claims to avoid;
- the brand rules and the style guide;
- the music source and its licence;
- the architecture and commands;
- the placeholders;
- the open items, in priority order.

## Pitfalls already paid for

- **Shell expansion:** zsh reads `"$s[0]"` inside an unquoted heredoc as an array index. Use `${s}` or `printf`.
- **Text masks:** A `reveal()` offset that is too small lets accent marks (Å, É) peek above the mask before the line slides in. The kit uses 145 %.
- **Blurry zoomed text:** `will-change: transform` on an element, or on any child of a parent you scale up, makes Chrome rasterize it once at the starting scale. The zoomed text then comes out soft. A plain `translate3d` is fine. Tested in Chrome 155.
- **Fonts:** They must be loaded before the first rendered frame. `READY` loads every weight you use, so add new weights to `S2.FONTS`. Canvas text needs explicit `document.fonts.load`.
- **Maps:** A map framing that looks fine alone can run into the HUD or the copy. Check the map at its widest and narrowest camera.
- **Exit timing:** A spring keeps moving after its start time. Start text exits at least 0.6 s before a scene boundary, and check the boundary frame for leftover lines.
- **Renders that differ between runs:** something uses `Math.random`, a timer or carried state. Find it and remove it.
- **Music drifting from picture:** re-run `beats.py` on the exact final track and retime from `beats.js`.
- **Footage:** Transcode clips to constant frame rate and all-intra (`-g 1`) before use, and seek them per frame. A scene's `render` may return a promise, and the renderer waits for it. H.264 in `<video>` needs the installed Google Chrome. Recipe in `references/patterns.md` §7.

## Files in this skill

| Path | What |
|---|---|
| `assets/template/` | Project scaffold: `CLAUDE.md` house rules, `index.html`, `src/kit.js`, `src/timeline.js`, `src/main.js`, two example scenes, `render.mjs`, Inter font |
| `scripts/sheet.sh` | Contact sheet from a stills folder or from a video; `--far N` for the distance test |
| `scripts/seam.sh` | Renders the first and last frame and reports PSNR (`inf` = seamless) |
| `scripts/synth.mjs` | Music (fallback) and sound effects synthesized in code, to WAV |
| `scripts/beats.py` | Beat grid of a track → `data/beats.json` and `data/beats.js` |
| `scripts/mix.sh` | Mixes audio files to -14 LUFS (two-pass loudnorm) |
| `scripts/prep-dotmap.mjs` | Dot-grid map data from world-atlas, with places and point sets projected in |
| `references/patterns.md` | Motion recipes: springs, camera, maps, transitions, isometric field, rebuilt UI, counters, footage, HUD, real API output |
| `references/critique.md` | Critique rounds: what to render, the reviewer brief and scores, the review log |
| `references/sound.md` | Music with the ElevenLabs CLI or synthesis, beat grid, sound effects, mix, licence |
| `references/booth-loops.md` | Format, legibility and logistics for screens on stands and in lobbies |
