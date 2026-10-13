// Shared helpers for every scene: brand tokens, easing, text reveals and the
// scene registry. Everything is a pure function of time, so any frame can be
// rendered on its own.
(() => {
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  // 0 before a, 1 after b, linear between: the building block of every animation.
  const prog = (t, a, b) => clamp((t - a) / (b - a));
  const ease = {
    linear: (x) => x,
    outExpo: (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x)),
    inExpo: (x) => (x <= 0 ? 0 : Math.pow(2, 10 * x - 10)),
    inOutExpo: (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x < 0.5 ? Math.pow(2, 20 * x - 10) / 2 : (2 - Math.pow(2, -20 * x + 10)) / 2),
    inOutCubic: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
    outCubic: (x) => 1 - Math.pow(1 - x, 3),
    inCubic: (x) => x * x * x,
    outBack: (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); },
  };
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
  function reveal(el, t, tin, tout, { stagger = 0.09, dur = 0.8, outDur = 0.42 } = {}) {
    let visible = false;
    el.querySelectorAll('.line > span').forEach((s, i) => {
      const a = ease.outExpo(prog(t, tin + i * stagger, tin + i * stagger + dur));
      const b = tout == null ? 0 : ease.inExpo(prog(t, tout + i * 0.05, tout + i * 0.05 + outDur));
      s.style.transform = `translate3d(0, ${(1 - a) * 145 - b * 145}%, 0)`;
      if (a > 0 && b < 1) visible = true;
    });
    el.style.visibility = visible ? 'visible' : 'hidden';
    return visible;
  }

  // Fade and rise for whole blocks (cards, UI panels).
  function rise(el, t, tin, tout, { dy = 40, dur = 0.7, outDur = 0.4 } = {}) {
    const a = ease.outExpo(prog(t, tin, tin + dur));
    const b = tout == null ? 0 : ease.inCubic(prog(t, tout, tout + outDur));
    const v = a * (1 - b);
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

  window.S2 = { clamp, lerp, prog, ease, hex, mix, rgb, rand, TOKENS, C, FONTS, reveal, rise, html, scenes, scene };
})();
