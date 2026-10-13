// Example end card: a short line and a call to action, then a collapse into the
// single dot the intro starts from (a seamless loop).
(() => {
  const { prog, ease, rgb, C, T, reveal, rise, html } = S2;
  let line, cta;

  S2.scene({
    id: 'outro', start: T.outro[0], end: T.outro[1],
    init(root) {
      root.insertAdjacentHTML('beforeend', `<style>
        .outro-cta-row{position:absolute;left:0;right:0;top:600px;text-align:center}
        .outro-cta{display:inline-block;padding:22px 48px;border-radius:999px;background:var(--accent);color:#111;font-weight:700;font-size:38px;white-space:nowrap}
      </style>`);
      line = html(`<div class="txt" style="left:0;right:0;top:380px;text-align:center">
        <div class="line h2" style="color:var(--ink)"><span>A closing line about the brand</span></div>
      </div>`);
      cta = html(`<div class="outro-cta-row"><span class="outro-cta">Call to action</span></div>`);
      root.append(line, cta);
    },
    render(t, lt, ctx) {
      reveal(line, t, T.outro[0] + 0.2, T.outro[1] - 0.9);
      rise(cta, t, T.outro[0] + 0.6, T.outro[1] - 0.9, { dy: 30 });
      const g = ease.outCubic(prog(t, T.outro[1] - 0.55, T.outro[1] - 0.05));
      if (g > 0) {
        ctx.fillStyle = rgb(C.accent);
        ctx.beginPath();
        ctx.arc(S2.WIDTH / 2, S2.HEIGHT / 2, 9 * g, 0, 6.2832);
        ctx.fill();
      }
    },
  });
})();
