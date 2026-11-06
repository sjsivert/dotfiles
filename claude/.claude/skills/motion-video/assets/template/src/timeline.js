// Every scene's window in seconds. Scenes read their start and end from here,
// so retiming the film is an edit to this file only.
(() => {
  // Beat grid: cuts land on beats, big moments on downbeats (S2.bar).
  // With music, load data/beats.js (from scripts/beats.py) before this file and
  // the grid is the one measured in the track; without it, a steady S2.BPM.
  const B = window.BEATS;
  S2.BPM = B ? B.bpm : 120;
  S2.beat = (n) => (B ? B.offset + n * B.period : n * 60 / S2.BPM);   // start of beat n, in s
  S2.bar = (n) => S2.beat((B ? B.bar_phase : 0) + 4 * n);             // downbeat of bar n

  S2.T = {
    intro: [0, S2.beat(12)],
    outro: [S2.beat(12), S2.beat(20)],
  };
  S2.DURATION = S2.beat(20);
  S2.FPS = 60;
  S2.WIDTH = 1920;   // 1080 × 1920 for a portrait screen; index.html reads these too
  S2.HEIGHT = 1080;
})();
