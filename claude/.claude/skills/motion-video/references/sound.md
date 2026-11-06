# Sound: music, effects, beat grid

For social and web clips, launch films and anything else with audio. Booth and info-screen loops stay silent (`booth-loops.md`).

Sound is where a film made in code starts to feel like a film. Plan it from the start, because the beat grid decides the cut points.

## Pipeline

1. **Pick a tempo before the storyboard.**
   - One bar is `240 / BPM` seconds, so 2.0 s at 120 BPM and 1.875 s at 128 BPM.
   - Storyboard in bars. Put scene windows in `src/timeline.js` on `S2.beat(n)`, and big moments on `S2.bar(n)`.
2. **Get music:**
   - first choice: the ElevenLabs CLI (below), saved to `audio/music.mp3`;
   - fallback: synthesized in code with `scripts/synth.mjs music`.
3. **Measure the beat grid** of the exact file you will use. Don't trust the BPM you asked for:
   ```bash
   uv run --no-project --with librosa python -I ~/.claude/skills/motion-video/scripts/beats.py audio/music.mp3 data
   ```
   Add `<script src="data/beats.js"></script>` before `src/timeline.js`. `S2.beat()` and `S2.bar()` now follow the track, so retime scenes where needed.
4. **Write the cue list** in `data/cues.json` from the same times the scenes use (see "Sound effects"). Then synthesize the effects:
   ```bash
   node ~/.claude/skills/motion-video/scripts/synth.mjs sfx --cues data/cues.json --dur 30 --out audio/sfx.wav
   ```
5. **Mix** to -14 LUFS integrated and -1 dBTP:
   ```bash
   ~/.claude/skills/motion-video/scripts/mix.sh audio/mix.wav audio/music.mp3 audio/sfx.wav
   ```
   Set `LUFS=-23` for broadcast (EBU R128) and `LUFS=-16` for a quiet room.
6. **Mux** while rendering:
   ```bash
   node render.mjs --sub 4 --audio audio/mix.wav --out out/film.mp4
   ```
7. **Check what you cannot hear.**
   - `mix.sh` prints the loudness.
   - Draw the waveform and compare its peaks with the cuts on the contact sheet:
     ```bash
     ffmpeg -i audio/mix.wav -lavfi showwavespic=s=1920x240:colors=white -frames:v 1 out/wave.png
     ```
   - Then ask the user to listen on headphones and on laptop speakers. You cannot hear the result, so say so.

## Music from the ElevenLabs CLI

**Install:**

- `brew install elevenlabs/tap/elevenlabs`
- or `npm install -g @elevenlabs/cli`
- or, without installing, `npx @elevenlabs/cli <command>`

**Authenticate:**

- Put `ELEVENLABS_API_KEY` in the environment, or in `.env` in the working directory. The CLI loads `.env` by itself.
- Or run `elevenlabs auth login`.
- Never print the key, and keep `.env` in `.gitignore`.

**Known bug** (CLI 1.4.0, checked 2026-10-13): the documented flag form `elevenlabs music compose --prompt … --music-length-ms …` fails locally with `Required parameter 'music_prompt.sections' is missing`. Send the request body with `--json` instead:

```bash
elevenlabs music compose \
  --json '{"prompt":"Minimal instrumental electronic pulse, 120 BPM, A minor, warm analog synths, tight kick, no vocals","music_length_ms":30000,"force_instrumental":true,"model_id":"music_v2_5"}' \
  --output-format mp3_48000_192 --output audio/music.mp3
```

**Structure on the bar grid:** use a composition plan. Each chunk is a section, and its `duration_ms` is a whole number of bars. Every chunk must be 3,000–120,000 ms, and v2 and v2.5 always respect the durations.

- Put BPM, key, genre and instruments in the first chunk's `positive_styles`, about 6–7 entries. They set the tone for the whole track.
- `force_instrumental` only works with a prompt. With a plan, put `"vocals", "lyrics"` in `negative_styles` instead.

```bash
cat > data/music-request.json <<'EOF'
{"model_id": "music_v2_5", "composition_plan": {"chunks": [
  {"text": "[Intro]", "duration_ms": 4000, "positive_styles": ["minimal electronic", "120 BPM", "A minor", "warm analog synths", "soft pads", "instrumental"], "negative_styles": ["vocals", "lyrics"]},
  {"text": "[Build]", "duration_ms": 16000, "positive_styles": ["tight kick", "pulsing bass", "rising energy"], "negative_styles": ["vocals"]},
  {"text": "[Outro]", "duration_ms": 10000, "positive_styles": ["resolve", "pads ring out"], "negative_styles": ["vocals"]}
]}}
EOF
elevenlabs music compose --json - --output-format mp3_48000_192 -o audio/music.mp3 < data/music-request.json
```

More CLI commands:

- **A draft plan to edit:** `elevenlabs music composition-plan create --prompt "…" --music-length-ms 30000 --model-id music_v2_5`. Plans cost no credits.
- **Scoring to picture** once the cut is locked: `elevenlabs music video_to_music --videos out/film-silent.mp4 --description "…" --tags cinematic --model-id music_v2_5 --output audio/music.mp3`. Measure the beats afterwards anyway.
- **Before trusting a new CLI version:** `--help` and `--schema` show the parameters, and `--dry-run` shows the request without spending credits. If the ElevenLabs `music` skill is installed, load it for the full API.

**Rules:**

- **Prompts:** never name artists or songs. The API rejects them with `bad_prompt`.
- **Model:** always pass `model_id` `music_v2_5`, because the API default is the deprecated v1.
- **Format:** `mp3_48000_192` matches the 48 kHz mix.

**Rights.** Raise these before publishing, and record the answers in `HANDOFF.md`:

- The Music API needs a paid plan.
- Under the Eleven Music terms (updated 09 Oct 2026), Starter to Pro cover individual use only. An organisation needs:
  - Scale for fewer than 10 employees;
  - Business for fewer than 50;
  - Enterprise otherwise.
- Film, TV and radio need Enterprise.
- Ask who owns the account and which plan it is on.

## Music synthesized in code (fallback)

```bash
node ~/.claude/skills/motion-video/scripts/synth.mjs music --bpm 120 --dur 30 --out audio/music.wav [--root 57] [--seed 1]
```

**What it plays:**

- a minor i–VI–III–VII progression on `--root` (MIDI note; 57 = A);
- pads from the start, then kick and off-beat bass after the intro;
- hats, claps and a plucked arpeggio from the fifth bar or the middle of the track, whichever comes first;
- pads alone in the last bar, which then fades out.

**Its grid is exact**, with beat 0 at 0.000 s. So skip `beats.js` and set `S2.BPM` to the same value. `beats.py` would report about 14 ms of detection latency.

It is a tidy, generic electronic bed, which suits a fallback and a placeholder for picture timing. It is not a signature track. Tell the user that, and ask them to listen.

## Sound effects synthesized in code

`data/cues.json` holds one entry per sound: `{ "t": seconds, "type": ..., "gain": 0–1, "len": seconds }`.

| Type | Use it for | Notes |
|---|---|---|
| `whoosh` | a scene cut or wipe | It peaks at `t`, so set `t` to the cut. `len` 0.5–0.8. |
| `pop` | a UI element or card that appears with a spring | |
| `click` | a cursor click or button press | |
| `tick` | counter steps, a chapter indicator advancing | Use sparingly. |
| `thump` | a big downbeat, the logo lock-up, a number landing | |

- **One sound per visual event,** not one per element. Keep gains around 0.4–0.8 under music.
- **Derive cue times from the timeline** so they move when scenes are retimed. Evaluate `src/timeline.js` in Node:

```js
// cues.mjs: node cues.mjs > data/cues.json
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const ctx = { window: {}, S2: {} };
try { vm.runInNewContext(readFileSync('data/beats.js', 'utf8'), ctx); } catch {}
vm.runInNewContext(readFileSync('src/timeline.js', 'utf8'), ctx);
const { T, bar } = ctx.S2;
const cues = [
  ...Object.values(T).slice(1).map(([start]) => ({ t: start, type: 'whoosh', len: 0.6, gain: 0.6 })),
  { t: bar(2), type: 'thump', gain: 0.8 },
];
console.log(JSON.stringify(cues, null, 1));
```

ElevenLabs can also generate effects (`elevenlabs text-to-sound-effects convert --text "soft digital whoosh" --duration-seconds 1 --output audio/whoosh.mp3`). Use it for a texture that synthesis cannot make, and place the file with ffmpeg `adelay`.
