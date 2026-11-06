// Shared helpers for every scene: brand tokens, springs, text reveals and the
// scene registry. Everything is a pure function of time, so any frame can be
// rendered on its own.
(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // 0 before a, 1 after b, linear between. Only for continuous, constant-speed
  // things: typing progress, a wave front, a slow drift, an opacity envelope.
  // Anything that moves from A to B uses a spring.
  const prog = (t, a, b) => clamp((t - a) / (b - a));

  // Damped spring from 0 to 1, as a closed-form function of the time since it
  // started. It accelerates, overshoots a hair if underdamped, and settles. It
  // snaps to exactly 1 once the remaining error is below 1e-4, so end states
  // and the loop seam are pixel-exact. To slow one down, scale time:
  // spring((t - a) * 0.5, SPRING.heavy).
  const SPRING = {
    type: { k: 170, d: 27 },   // text and big type: no overshoot, ~0.55 s
    ui: { k: 300, d: 28 },     // buttons, cards, cursor: ~1 % overshoot, ~0.4 s
    heavy: { k: 80, d: 18 },   // logos, maps, camera: weighty, no overshoot, ~0.8 s
  };
  function spring(t, { k, d } = SPRING.type) {
    if (t <= 0) return 0;
    const w0 = Math.sqrt(k), z = d / (2 * w0);
    if (z < 1) {
      const wd = w0 * Math.sqrt(1 - z * z);
      const env = Math.exp(-z * w0 * t);
      if (env / Math.sqrt(1 - z * z) < 1e-4) return 1;   // bound on the remaining wobble
      return 1 - env * (Math.cos(wd * t) + (z * w0 / wd) * Math.sin(wd * t));
    }
    let v;
    if (z === 1) v = 1 - Math.exp(-w0 * t) * (1 + w0 * t);
    else {
      const s = w0 * Math.sqrt(z * z - 1), r1 = -z * w0 + s, r2 = -z * w0 - s;
      v = 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
    }
    return 1 - v < 1e-4 ? 1 : v;                          // monotonic, so snap when close
  }
  // A value with several targets: keys = [[startTime, value], ...]. One spring
  // per change, stacked, so a move that changes target mid-flight stays smooth
  // and any frame can still be drawn without replaying the ones before it.
  function track(t, keys, s = SPRING.type) {
    let v = keys[0][1];
    for (let i = 1; i < keys.length; i++) v += (keys[i][1] - keys[i - 1][1]) * spring(t - keys[i][0], s);
    return v;
  }
  // 0 → 1 from tin, back to 0 from tout (null: stays in).
  const inOut = (t, tin, tout, s = SPRING.type) => spring(t - tin, s) - (tout == null ? 0 : spring(t - tout, s));

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  const rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  // Seeded noise in [0, 1): use instead of Math.random so frames are repeatable.
  const rand = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };

  // Brand tokens. Replace with the client's design system; main.js copies them
  // into CSS variables (--bg, --ink, ...) so CSS and canvas share one source.
  const TOKENS = {
    bg: '#16202A', bgAlt: '#24323F', ink: '#FFFFFF', muted: '#C9D2DA',
    accent: '#FF8A5C', accentInk: '#FFA985', accent2: '#5FB3C4',
  };
  const C = Object.fromEntries(Object.entries(TOKENS).map(([k, v]) => [k, hex(v)]));
  // Every font face the film uses, so READY waits for all of them.
  const FONTS = ['400 100px Inter', '700 100px Inter'];

  // Slides each `.line > span` up from behind its line's mask, then out again.
  // The 145 % offset keeps accents (Å, É) hidden until the line moves.
  function reveal(el, t, tin, tout, { stagger = 0.09, outStagger = 0.05, s = SPRING.type } = {}) {
    let visible = false;
    el.querySelectorAll('.line > span').forEach((span, i) => {
      const a = spring(t - tin - i * stagger, s);
      const b = tout == null ? 0 : spring(t - tout - i * outStagger, s);
      span.style.transform = `translate3d(0, ${(1 - a) * 145 - b * 145}%, 0)`;
      if (a > 0 && b < 1) visible = true;
    });
    el.style.visibility = visible ? 'visible' : 'hidden';
    return visible;
  }

  // Rise with a short fade, for whole blocks (cards, UI panels). Use it
  // sparingly: a film where everything fades in looks generated. Prefer masks,
  // wipes and morphing containers.
  function rise(el, t, tin, tout, { dy = 40, s = SPRING.ui } = {}) {
    const a = spring(t - tin, s);
    const b = tout == null ? 0 : spring(t - tout, s);
    const v = clamp(a * 1.6) * (1 - b);
    el.style.opacity = v;
    el.style.transform = `translate3d(0, ${(1 - a) * dy - b * dy * 0.5}px, 0)`;
    el.style.visibility = v > 0.001 ? 'visible' : 'hidden';
    return v;
  }

  const html = (s) => {
    const d = document.createElement('div');
    d.innerHTML = s.trim();
    return d.firstElementChild;
  };

  const scenes = [];
  const scene = (def) => scenes.push(def);

  window.S2 = { clamp, lerp, prog, SPRING, spring, track, inOut, hex, mix, rgb, rand, TOKENS, C, FONTS, reveal, rise, html, scenes, scene };
})();
