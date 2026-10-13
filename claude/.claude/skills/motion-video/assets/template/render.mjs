// Renders index.html frame by frame in headless Chrome and pipes PNG frames to ffmpeg.
// The page exposes window.DURATION (s), window.WIDTH/HEIGHT (px), window.READY (promise)
// and window.renderAt(t), which may return a promise (e.g. while a <video> seeks).
//
//   node render.mjs                                   whole film -> out/video.mp4
//   node render.mjs --out out/v2.mp4                  choose the output file
//   node render.mjs --from 30 --to 45 --out out/p.mp4 render a range only
//   node render.mjs --stills 0,2.5,7 --dir out/s      PNG stills named still-<t>.png
//   node render.mjs --seam --dir out/seam             first and last frame, to compare the loop seam
//   --fps (default: the page's S2.FPS)   --scale 2 (4K from a 1080p stage)   --crf 16   --page index.html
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
const CRF = opt('crf', '16');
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
  duration: window.DURATION, width: window.WIDTH || 1920, height: window.HEIGHT || 1080, pageFps: window.FPS || 30,
}));
if (!FPS) FPS = pageFps;
if (args.includes('--seam')) stills = [0, (Math.round(duration * FPS) - 1) / FPS];
await page.setViewportSize({ width, height });

const frameAt = async (t) => {
  await page.evaluate((t) => window.renderAt(t), t);
  return page.screenshot({ type: 'png' });
};

if (stills) {
  mkdirSync(stillDir, { recursive: true });
  for (const t of stills) {
    const file = `${stillDir}/still-${t.toFixed(2).padStart(6, '0')}.png`;
    writeFileSync(file, await frameAt(t));
    console.log(file);
  }
} else {
  mkdirSync(dirname(out), { recursive: true });
  const from = Number(opt('from', 0));
  const to = Math.min(Number(opt('to', duration)), duration);
  const first = Math.round(from * FPS), last = Math.round(to * FPS);
  const ff = spawn('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', CRF, '-r', String(FPS),
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', out,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  const started = Date.now();
  for (let f = first; f < last; f++) {
    const buf = await frameAt(f / FPS);
    if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    if ((f - first) % FPS === 0) process.stdout.write(`\rframe ${f - first}/${last - first}`);
  }
  ff.stdin.end();
  await new Promise((r) => ff.on('close', r));
  console.log(`\n${out}: ${last - first} frames in ${((Date.now() - started) / 1000).toFixed(1)} s`);
}
await browser.close();
