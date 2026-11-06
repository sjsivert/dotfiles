// Example scene: a ripple of dots on the canvas and a two-line headline in the
// DOM. Copy this file as the starting point for new scenes.
(() => {
  const { prog, spring, SPRING, mix, rgb, C, T, reveal, html } = S2;
  const SPACING = 24;
  let title;

  S2.scene({
    id: 'intro', start: T.intro[0], end: T.intro[1],
    init(root) {
      title = html(`<div class="txt" style="left:150px;top:360px">
        <div class="line h1"><span>Your headline</span></div>
        <div class="line h1"><span class="hl">goes here.</span></div>
      </div>`);
      root.append(title);
    },
    render(t, lt, ctx) {
      // A wave front runs out from the centre; dots it has passed stay lit.
      const R = 1400 * spring((lt - 0.1) * 0.45, SPRING.heavy);
      const out = spring(lt - (T.intro[1] - T.intro[0] - 1.1), SPRING.type);
      for (let y = SPACING / 2; y < S2.HEIGHT; y += SPACING) {
        for (let x = SPACING / 2; x < S2.WIDTH; x += SPACING) {
          const dist = Math.hypot(x - S2.WIDTH / 2, y - S2.HEIGHT / 2);
          const d = dist - R;
          // Ramp the wave in so frame 0 shows only the start dot (the loop seam).
          const wave = Math.exp(-((d / 60) ** 2)) * prog(lt, 0.08, 0.22) * (1 - prog(lt, 1.6, 2.2));
          // Something always moves: a slow swell keeps rolling through the field during the hold.
          const swell = 0.35 * Math.max(0, Math.sin(dist / 140 - lt * 2.2)) * prog(lt, 1.6, 2.6);
          const r = (1.6 * Math.min(1, Math.max(0, -d / 90)) * (1 + swell) + 5 * wave) * (1 - out);
          if (r < 0.15) continue;
          ctx.fillStyle = rgb(mix(C.bgAlt, C.accent, Math.min(1, wave * 1.5 + swell * 0.5)));
          ctx.beginPath();
          ctx.arc(x, y, r, 0, 6.2832);
          ctx.fill();
        }
      }
      // The loop starts on the same dot the outro ends on, so there is no seam.
      if (lt < 0.5) {
        ctx.fillStyle = rgb(C.accent, 1 - prog(lt, 0.2, 0.45));
        ctx.beginPath();
        ctx.arc(S2.WIDTH / 2, S2.HEIGHT / 2, 9 + 10 * spring(lt - 0.05, SPRING.ui), 0, 6.2832);
        ctx.fill();
      }
      reveal(title, t, 0.6, T.intro[1] - 0.9);
    },
  });
})();
