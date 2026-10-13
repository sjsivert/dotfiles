// Every scene's window in seconds. Scenes read their start and end from here,
// so retiming the film is an edit to this file only.
(() => {
  S2.T = {
    intro: [0, 6],
    outro: [6, 10],
  };
  S2.DURATION = 10;
  S2.FPS = 30;
  S2.WIDTH = 1920;   // 1080 × 1920 for a portrait screen; index.html reads these too
  S2.HEIGHT = 1080;
})();
