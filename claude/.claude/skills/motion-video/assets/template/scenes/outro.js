// Example end card: a short line and a call to action in a pill that grows out
// of a dot and collapses back into the single dot the intro starts from. One
// shape that never cuts, and a seamless loop.
(() => {
  const { spring, SPRING, rgb, C, T, reveal, html } = S2;
  const DOT = 18;            // the loop dot's diameter (the intro starts from it)
  let line, pill, label, W = 0, H = 0;

  S2.scene({
    id: 'outro', start: T.outro[0], end: T.outro[1],
    init(root) {
      root.insertAdjacentHTML('beforeend', `<style>
        .outro-pill{position:absolute;left:50%;top:${S2.HEIGHT / 2}px;transform:translate(-50%,-50%);display:flex;align-items:center;height:88px;padding:0 52px;border-radius:44px;background:var(--accent);color:#111;font-weight:700;font-size:38px;white-space:nowrap}
      </style>`);
      line = html(`<div class="txt" style="left:0;right:0;top:340px;text-align:center">
        <div class="line h2" style="color:var(--ink)"><span>A closing line about the brand</span></div>
      </div>`);
      pill = html(`<div class="outro-pill"><div class="line"><span>Call to action</span></div></div>`);
      label = pill.querySelector('.line');
      root.append(line, pill);
    },
    ready() { W = pill.offsetWidth; H = pill.offsetHeight; },
    render(t, lt, ctx) {
      const [a, b] = T.outro;
      reveal(line, t, a + 0.2, b - 1.5);
      // Dot pops in, stretches into the pill; later shrinks back to the loop dot.
      const grow = spring(t - (a + 0.45), SPRING.ui), stretch = spring(t - (a + 0.65), SPRING.ui);
      const unstretch = spring(t - (b - 1.0), SPRING.ui), shrink = spring(t - (b - 0.8), SPRING.ui);
      const h = H * grow - (H - DOT) * shrink;
      const w = h + (W - H) * (stretch - unstretch);
      // The label enters after the morph starts and leaves before the next one.
      reveal(label, t, a + 0.85, b - 1.45);
      const handoff = t >= b - 0.08;   // shrink has settled: the canvas dot takes over
      pill.style.visibility = h > 0.5 && !handoff ? 'visible' : 'hidden';
      pill.style.clipPath = `inset(${(H - h) / 2}px ${(W - w) / 2}px round ${h / 2}px)`;
      if (handoff) {
        ctx.fillStyle = rgb(C.accent);
        ctx.beginPath();
        ctx.arc(S2.WIDTH / 2, S2.HEIGHT / 2, DOT / 2, 0, 6.2832);
        ctx.fill();
      }
    },
  });
})();
