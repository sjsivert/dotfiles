// Mounts every registered scene and exposes window.renderAt(t), DURATION, WIDTH,
// HEIGHT and READY for render.mjs. Opening index.html directly gives a live
// preview: space pauses, arrows step one frame, shift+arrows one second, ?t=12
// opens paused at 12 s.
(() => {
  const { scenes, TOKENS, FONTS, DURATION, FPS, WIDTH, HEIGHT } = S2;
  Object.assign(window, { DURATION, FPS, WIDTH, HEIGHT });

  const kebab = (s) => s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
  for (const [k, v] of Object.entries(TOKENS)) document.documentElement.style.setProperty(`--${kebab(k)}`, v);

  const stage = document.getElementById('stage');
  stage.style.width = `${WIDTH}px`;
  stage.style.height = `${HEIGHT}px`;
  const cv = document.getElementById('cv');
  cv.width = WIDTH;
  cv.height = HEIGHT;
  const ctx = cv.getContext('2d');
  const layers = document.getElementById('layers');

  for (const s of scenes) {
    s.root = document.createElement('div');
    s.root.className = 'scene';
    s.root.id = `scene-${s.id}`;
    layers.appendChild(s.root);
    s.init?.(s.root);
  }

  // Scenes may return a promise (a <video> seeking); render.mjs waits for it.
  function renderAt(t) {
    t = ((t % DURATION) + DURATION) % DURATION;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    ctx.fillStyle = TOKENS.bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    const pending = [];
    for (const s of scenes) {
      const on = t >= s.start - (s.pre ?? 0) && t < s.end + (s.post ?? 0);
      s.root.style.display = on ? 'block' : 'none';
      if (on) {
        const r = s.render(t, t - s.start, ctx);
        if (r && typeof r.then === 'function') pending.push(r);
      }
    }
    return pending.length ? Promise.all(pending) : undefined;
  }
  window.renderAt = renderAt;

  window.READY = Promise.all([
    ...FONTS.map((f) => document.fonts.load(f)),
    ...[...document.images].map((img) => img.decode().catch(() => {})),
    ...[...document.querySelectorAll('video')].map((v) => new Promise((r) => (v.readyState >= 2 ? r() : v.addEventListener('loadeddata', r, { once: true })))),
  ]).then(() => scenes.forEach((s) => s.ready?.()));

  const params = new URLSearchParams(location.search);
  if (!params.has('render')) {
    const fit = () => {
      const k = Math.min(innerWidth / WIDTH, innerHeight / HEIGHT);
      stage.style.transform = `translate(${(innerWidth - WIDTH * k) / 2}px, ${(innerHeight - HEIGHT * k) / 2}px) scale(${k})`;
    };
    fit();
    addEventListener('resize', fit);
    let playing = !params.has('t'), cur = Number(params.get('t') || 0), t0 = 0;
    const clock = S2.html('<div id="clock"></div>');
    document.body.appendChild(clock);
    addEventListener('keydown', (e) => {
      if (e.code === 'Space') playing = !playing;
      if (e.code === 'ArrowRight') { playing = false; cur += e.shiftKey ? 1 : 1 / FPS; }
      if (e.code === 'ArrowLeft') { playing = false; cur -= e.shiftKey ? 1 : 1 / FPS; }
      t0 = performance.now() - cur * 1000;
    });
    window.READY.then(() => {
      t0 = performance.now() - cur * 1000;
      const loop = (now) => {
        if (playing) cur = ((now - t0) / 1000) % DURATION;
        renderAt(cur);
        clock.textContent = `${cur.toFixed(2)} s`;
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    });
  } else {
    stage.style.transform = 'none';
  }
})();
