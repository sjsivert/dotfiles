// Renders index.html frame by frame in headless Chrome and pipes PNG frames to ffmpeg.
// The page exposes window.DURATION (s), window.WIDTH/HEIGHT (px), window.READY (promise)
// and window.renderAt(t), which may return a promise (e.g. while a <video> seeks).
//
//   node render.mjs                                   whole film -> out/video.mp4
//   node render.mjs --sub 4 --out out/v2.mp4          final quality: 4 blended subframes = motion blur
//   node render.mjs --from 30 --to 45 --out out/p.mp4 render a range only
//   node render.mjs --stills 0,2.5,7 --dir out/s      PNG stills named still-<t>.png
//   node render.mjs --strip 4.1 --dir out/strip       12 consecutive frames from 4.1 s, to catch glitches
//   node render.mjs --seam --dir out/seam             first and last frame, to compare the loop seam
//   node render.mjs --audio audio/mix.wav --out ...   mux a soundtrack (otherwise the file has no audio)
//   --fps (default: the page's S2.FPS)   --shutter 180 (degrees, with --sub)   --scale 2 (4K from a
//   1080p stage)   --crf 16   --maxrate 12M (cap the bitrate for TVs and signage players)   --page index.html
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? fallback : args[i + 1];
};
let FPS = Number(opt('fps', 0));
const SCALE = Number(opt('scale', 1));
const SUB = Math.max(1, Math.round(Number(opt('sub', 1))));
const SHUTTER = Number(opt('shutter', 180)) / 360;
const CRF = opt('crf', '16');
const MAXRATE = opt('maxrate', null);
const AUDIO = opt('audio', null);
const pageFile = opt('page', 'index.html');
const out = opt('out', 'out/video.mp4');
let stills = args.includes('--stills') ? opt('stills', '0').split(',').map(Number) : null;
const stillDir = opt('dir', 'out/stills');

async function launch() {
  try {
    return await chromium.launch({ channel: 'chrome' });
  } catch {
    // No system Chrome: fall back to Playwright's own build (npx playwright install chromium).
    return chromium.launch();
  }
}

const browser = await launch();
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: SCALE });
page.on('pageerror', (e) => console.error('page error:', e.message));
page.on('console', (m) => m.type() === 'error' && console.error('console:', m.text()));
await page.goto(pathToFileURL(resolve(pageFile)).href + '?render=1');
await page.evaluate(() => window.READY);
const { duration, width, height, pageFps } = await page.evaluate(() => ({
  duration: window.DURATION, width: window.WIDTH || 1920, height: window.HEIGHT || 1080, pageFps: window.FPS || 60,
}));
if (!FPS) FPS = pageFps;
if (args.includes('--seam')) stills = [0, (Math.round(duration * FPS) - 1) / FPS];
if (args.includes('--strip')) {
  const t0 = Number(opt('strip', 0));
  stills = Array.from({ length: 12 }, (_, i) => (Math.round(t0 * FPS) + i) / FPS);
}
await page.setViewportSize({ width, height });

const frameAt = async (t) => {
  await page.evaluate((t) => window.renderAt(t), t);
  return page.screenshot({ type: 'png' });
};

if (stills) {
  mkdirSync(stillDir, { recursive: true });
  for (const t of stills) {
    const file = `${stillDir}/still-${t.toFixed(3).padStart(7, '0')}.png`;
    writeFileSync(file, await frameAt(t));
    console.log(file);
  }
} else {
  mkdirSync(dirname(out), { recursive: true });
  const from = Number(opt('from', 0));
  const to = Math.min(Number(opt('to', duration)), duration);
  const first = Math.round(from * FPS), last = Math.round(to * FPS);
  // Motion blur: SUB samples spread over the open shutter (180° = half the frame
  // interval), averaged by tmix; select keeps one blended frame per SUB inputs.
  const blur = SUB > 1 ? ['-vf', `tmix=frames=${SUB},select='eq(mod(n,${SUB}),${SUB - 1})',setpts=N/${FPS}/TB`] : [];
  const audioIn = AUDIO ? ['-ss', String(from), '-i', AUDIO] : [];
  const audioOut = AUDIO ? ['-map', '0:v', '-map', '1:a', '-c:a', 'aac', '-b:a', '192k', '-shortest'] : ['-an'];
  const rate = MAXRATE ? ['-maxrate', MAXRATE, '-bufsize', `${parseFloat(MAXRATE) * 2}${MAXRATE.replace(/[\d.]/g, '')}`] : [];
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS * SUB), '-i', '-', ...audioIn,
    ...blur, '-c:v', 'libx264', '-preset', 'slow', '-crf', CRF, ...rate, '-r', String(FPS),
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ...audioOut, out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const started = Date.now();
  for (let f = first; f < last; f++) {
    for (let k = 0; k < SUB; k++) {
      const buf = await frameAt((f + (k / SUB) * SHUTTER) / FPS);
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    if ((f - first) % FPS === 0) process.stdout.write(`\rframe ${f - first}/${last - first}`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(`\n${out}: ${last - first} frames${SUB > 1 ? ` × ${SUB} subframes` : ''} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}
await browser.close();
