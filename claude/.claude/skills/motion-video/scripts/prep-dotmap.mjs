// Precomputes a dot-grid map so the page only has to draw circles.
// Each grid point inside a listed country becomes [x, y, code]; named places and
// optional extra points (e.g. municipalities) are projected into the same space.
//
// Copy it into the project (Node resolves d3-geo next to the script), then:
//   npm i -D d3-geo world-atlas topojson-client
//   cp ~/.claude/skills/motion-video/scripts/prep-dotmap.mjs . && node prep-dotmap.mjs \
//     --countries "Norway:NO,Sweden:SE,Finland:FI,Estonia:EE" \
//     --fit "4.5,57.8;31.5,71.2;31.5,59.5;10,71.2" \
//     --places "lefdal:5.58,61.92;kajaani:27.73,64.22" \
//     --points data/kommuner.json --max-lat 72 --spacing 12 --out data/map.js
//
// --countries   world-atlas country names with a short code (names as in Natural Earth)
// --fit         lon,lat points the framing must contain (the projection is fitted to them)
// --points      optional JSON array of {lonlat:[lon,lat], ...}; projected as MAP.points2
// --max-lat     drop polygons that reach above this latitude (e.g. Svalbard)
// --size        stage size, default 1920x1080; --margin default 40 (px)
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { geoConicConformal, geoContains } from 'd3-geo';
import { feature } from 'topojson-client';

const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(`--${n}`); return i === -1 ? f : args[i + 1]; };
const [W, H] = opt('size', '1920x1080').split('x').map(Number);
const SPACING = Number(opt('spacing', 12));
const MARGIN = Number(opt('margin', 40));
const maxLat = opt('max-lat') ? Number(opt('max-lat')) : null;
const pairs = (s) => s.split(';').filter(Boolean).map((p) => p.split(',').map(Number));

const atlas = resolve('node_modules/world-atlas/countries-50m.json');
const topo = JSON.parse(readFileSync(atlas, 'utf8'));
const all = feature(topo, topo.objects.countries).features;

const wanted = opt('countries', '').split(',').filter(Boolean).map((s) => s.split(':'));
const shapes = wanted.map(([name, code]) => {
  const f = all.find((c) => c.properties.name === name);
  if (!f) throw new Error(`country not found in world-atlas: ${name}`);
  if (maxLat != null && f.geometry.type === 'MultiPolygon') {
    const coordinates = f.geometry.coordinates.filter((poly) => poly[0].every(([, lat]) => lat < maxLat));
    return { code: code || name, f: { ...f, geometry: { type: 'MultiPolygon', coordinates } } };
  }
  return { code: code || name, f };
});

const fit = pairs(opt('fit', ''));
if (!fit.length) throw new Error('--fit needs at least two lon,lat points');
const lats = fit.map((p) => p[1]), lons = fit.map((p) => p[0]);
const midLon = (Math.min(...lons) + Math.max(...lons)) / 2;
const projection = geoConicConformal()
  .parallels([Math.min(...lats) + 2, Math.max(...lats) - 2])
  .rotate([-midLon, 0])
  .fitExtent([[MARGIN, MARGIN], [W - MARGIN, H - MARGIN]], { type: 'MultiPoint', coordinates: fit });

const round = ([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10];
const points = [];
for (let y = SPACING / 2; y < H; y += SPACING) {
  for (let x = SPACING / 2; x < W; x += SPACING) {
    const hit = shapes.find((s) => geoContains(s.f, projection.invert([x, y])));
    if (hit) points.push([x, y, hit.code]);
  }
}
const places = Object.fromEntries(
  (opt('places', '') || '').split(';').filter(Boolean).map((p) => {
    const [name, ll] = p.split(':');
    return [name, round(projection(ll.split(',').map(Number)))];
  }),
);
const points2 = opt('points')
  ? JSON.parse(readFileSync(opt('points'), 'utf8')).map((p) => ({ ...p, xy: round(projection(p.lonlat)) }))
  : [];

const out = opt('out', 'data/map.js');
writeFileSync(out, `window.MAP = ${JSON.stringify({ width: W, height: H, spacing: SPACING, places, points, points2 })};\n`);
const count = points.reduce((a, [, , c]) => ((a[c] = (a[c] || 0) + 1), a), {});
console.log(out, points.length, 'dots', count, 'places', places, points2.length ? `${points2.length} extra points` : '');
