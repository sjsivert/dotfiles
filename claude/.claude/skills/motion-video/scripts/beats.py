# Measures a track's beat grid so cuts land on the music. Run it on the exact
# file that goes into the final mix (re-run it whenever the track changes):
#
#   uv run --no-project --with librosa python -I beats.py audio/music.mp3 data
#
# Writes data/beats.json and data/beats.js (window.BEATS). Load beats.js before
# src/timeline.js; S2.beat(n) then returns beat n of a regular grid fitted to
# the detected beats and extended back to 0 s (detection only starts where the
# drums do). For a track whose tempo changes, use BEATS.measured instead.
# Downbeats assume the first detected beat is beat 1 of a bar: check that
# against the music before you put big moments on them.
import json
import pathlib
import sys

import librosa
import numpy as np

src = sys.argv[1]
out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "data")
out.mkdir(parents=True, exist_ok=True)

y, sr = librosa.load(src, sr=None, mono=True)
tempo, frames = librosa.beat.beat_track(y=y, sr=sr, units="frames")
beats = librosa.frames_to_time(frames, sr=sr).round(3).tolist()
onset = librosa.onset.onset_strength(y=y, sr=sr)
peaks = librosa.util.peak_pick(onset, pre_max=3, post_max=3, pre_avg=3, post_avg=5, delta=0.5, wait=10)

duration = len(y) / sr
if len(beats) < 4:
    sys.exit(f"only {len(beats)} beats detected in {src}: no grid to fit")

# Least-squares fit beats[i] = a + period * k_i, where k_i counts beats
# (so a skipped detection does not shift the grid), then extend it to 0 s.
p0 = 60 / float(np.atleast_1d(tempo)[0])
k = np.round((np.array(beats) - beats[0]) / p0)
period, a = np.polyfit(k, beats, 1)
first = int(np.floor(a / period))           # grid beats before the first detection
offset = a - first * period
grid = [round(offset + period * n, 3) for n in range(int((duration - offset) / period) + 1)]
bar_phase = first % 4                        # the first detected beat starts a bar

data = {
    "source": pathlib.Path(src).name,
    "duration": round(duration, 3),
    "bpm": round(60 / period, 3),
    "period": round(float(period), 6),
    "offset": round(float(offset), 4),
    "bar_phase": bar_phase,
    "beats": grid,
    "downbeats": grid[bar_phase::4],
    "measured": beats,
    "hits": librosa.frames_to_time(peaks, sr=sr).round(3).tolist(),
}
(out / "beats.json").write_text(json.dumps(data, indent=1))
(out / "beats.js").write_text("window.BEATS = " + json.dumps(data) + ";\n")
print(f"{out}/beats.json: {data['bpm']} BPM, grid offset {data['offset']} s, {len(grid)} beats, "
      f"first detected at {beats[0]} s, {len(data['hits'])} hits")
