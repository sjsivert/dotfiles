# Critique rounds

The first version is always mid. The method is to iterate:

1. render stills;
2. have a harsh reviewer score them;
3. fix the 3 worst problems;
4. repeat.

Run at least 3 rounds before showing a version to the user, and stop when every score is 8 or higher. The early style test (SKILL.md step 4) is the exception: show it after one round, because its job is to get a reaction to the direction.

## Material for each round

Render into `out/review-N/` so the rounds stay comparable:

- **Contact sheet:** one still per beat, bar or 1–2 s, plus every scene boundary and the moment each scene is fully on screen. Then run `scripts/sheet.sh out/review-N`.
- **Distance sheet:** `scripts/sheet.sh --far N out/review-N`. Pick `N` for the screen:
  - booth on a 55″ 1080p screen: 8 for a glance from 3 m, 12 for 5 m;
  - phone: shrink to 360 px wide, so `--far 3` for 9:16 at 1080 wide and `--far 5` for 16:9;
  - 4K renders: double `N`.
- **Strips around every fast moment** (wipes, dives, morphs, counters): `node render.mjs --strip <t> --dir out/review-N/strip-<t>`, then `sheet.sh` on that folder. Twelve consecutive frames show jumps, overlaps and text cut by masks.
- **Loop:** the `scripts/seam.sh` result.
- **Sound:** the waveform image and `data/cues.json`.
- **Context:**
  - `docs/plan.md` (the storyboard);
  - the facts and claims to avoid from `docs/research.md`;
  - the brand rules;
  - `docs/style_guide.md` if there is a reference;
  - the previous round's problem list, so the reviewer can confirm each fix.

## The reviewer

Use a fresh subagent each round, with no history in the build, because after many iterations you stop seeing problems. Give it the image paths and the context, and this brief:

> You are a harsh motion director reviewing a [format, e.g. "90 s silent booth loop on a 55″ TV, read from 3–5 m"]. You are not its proud author. Open every image and look at it properly.
>
> Score each from 1 to 10, with one line of evidence:
> 1. **Hook:** does the first 2 s stop a passer-by or a thumb?
> 2. **Readability:** on the distance sheet, can every message be read? Name any text that cannot.
> 3. **Motion quality:** in the strips, do moves accelerate and settle? Is there anything sliding at constant speed, stopping dead, jumping between neighbouring frames or blurred by scaling?
> 4. **Life and variety:** does something move in every frame, and does a new visual event arrive every 3–5 s? Is any beat dead?
> 5. **Composition:** are the fixed zones respected? Look for collisions with the logo or HUD, crowded frames, and text left over from the previous scene.
> 6. **Brand:** are the fonts, colours, logo, sender rules and accent use right?
> 7. **Truth:** does every on-screen claim match the research? Is anything on the claims-to-avoid list?
> 8. **Loop or sound:** is the seam identical? Or do cuts and hits land on the beat?
>
> Then list the 3 biggest problems, most severe first. For each, give the timestamp, what is wrong, why it matters and a concrete fix. Hunt for:
> - text overlapping during swaps;
> - everything fading in;
> - a centred title on a gradient;
> - corner labels and frame borders;
> - glow or gradients on UI;
> - generic particle bursts;
> - blurry scaled-up text;
> - text clipped by masks;
> - a beat where nothing happens;
> - a stutter at the loop seam.
>
> Confirm or reject each fix from the previous round. Do not praise. Return the scores as a table and then the problems.

## After the review

- **Fix the 3 problems.** Re-render only the affected seconds, using `--stills`, `--strip` or `--from/--to`.
- **Log the round** in `docs/review_log.md`: the round number, the scores, the problems with timestamps, and what you changed. The log shows the user, and the next session, why the film looks the way it does.
- **When you disagree with a point,** say so in the log and to the user rather than quietly skipping it.
- **Remember the limits of the scores.** They come from a model reviewing stills, so they force a decision but do not prove anything. Pacing and sound only show in motion, and the user's eyes on the moving film are the final review.
