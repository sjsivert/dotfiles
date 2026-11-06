# Motion house rules

This folder is a film made in code with the `motion-video` skill. These rules apply to every session and every subagent that works here. The skill, with its scripts, is in `~/.claude/skills/motion-video/` and has the full workflow.

## Render contract

- The film is a pure function of time: `window.renderAt(t)` paints frame `t`, in any order.
- Never use `Math.random` (use `S2.rand`), `Date.now`, timers, CSS transitions or animations, `requestAnimationFrame` in scenes, or state carried from one frame to the next.
- Preview: `node render.mjs --stills ...` and `--from/--to`. Final: `node render.mjs --sub 4 --out out/film.mp4` (60 fps, 4 blended subframes for motion blur, H.264 yuv420p, CRF 16).

## Motion

- Every move from A to B is a spring: `S2.spring(t - start, S2.SPRING.type | ui | heavy)`. No easing curves. Tiny overshoot on UI, none on type.
- A value with more than one target (camera, cursor, a box that resizes) uses `S2.track()`. Never restart a spring.
- `S2.prog()` is only for continuous, constant-speed things: typing, a wave front, a slow drift, an opacity envelope.
- Something always moves, even while text holds. A new visual event every 3–5 s. The hook lands in the first 2 s.
- Text inside a morphing container enters after the morph starts and leaves before the next one.

## Look

- Banned: a centred title on a gradient, everything fading in, corner labels and frame borders, glow on UI, gradients on UI, generic particle bursts, bouncy easing, dead time.
- One display font, one UI font, one accent colour, unless the brand says otherwise.
- Real product UI, real logos and real output only. Never invent screens or redraw a logo.

## Sound (only when the film has sound)

- Music from the ElevenLabs CLI. Without a key, synthesize it with `node ~/.claude/skills/motion-video/scripts/synth.mjs music`.
- Sound effects are synthesized in code from a cue list on the beat grid.
- Cuts land on `S2.beat(n)`, big moments on `S2.bar(n)`. Measure the final track with `scripts/beats.py`.
- Mix to -14 LUFS with `scripts/mix.sh`.

## Before showing anything

1. Render a contact sheet, plus a distance sheet (`scripts/sheet.sh --far 12`).
2. Have a fresh-eyes reviewer score it and name the 3 worst problems with timestamps.
3. Fix them, log the round in `docs/review_log.md`, and repeat.
4. Run at least 3 rounds, and keep going until every score is 8 or higher.
