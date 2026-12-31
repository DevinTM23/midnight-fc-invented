/** Turns Natural Earth's public-domain coastlines (world-atlas) into a small land map: one bit per degree, run-length coded. */
import { readFileSync, writeFileSync } from 'node:fs';
import { feature } from 'topojson-client';
const world = JSON.parse(readFileSync(new URL('../node_modules/world-atlas/land-110m.json', import.meta.url)));
const f = feature(world, world.objects.land), polys = (f.features ?? [f]).flatMap((x) => x.geometry.type === 'Polygon' ? [x.geometry.coordinates] : x.geometry.coordinates);
const boxes = polys.map((p) => { const xs = p[0].map((c) => c[0]), ys = p[0].map((c) => c[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]; });
const inside = (ring, x, y) => { let on = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [a, b] = ring[i], [c, d] = ring[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) on = !on; } return on; };
const STEP = 0.75, W = 360 / STEP, H = 180 / STEP, runs = []; let now = 0, n = 0, land = 0;
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = -180 + (i + 0.5) * STEP, y = 90 - (j + 0.5) * STEP, v = polys.some((p, k) => x >= boxes[k][0] && x <= boxes[k][1] && y >= boxes[k][2] && y <= boxes[k][3] && p.reduce((o, r) => o !== inside(r, x, y), false)) ? 1 : 0; land += v; if (v === now) n++; else { runs.push(n.toString(36)); now = v; n = 1; } }
runs.push(n.toString(36));
writeFileSync(new URL('../apps/client/src/land.ts', import.meta.url), `/** World land map, ${W} by ${H}, from Natural Earth (public domain). Runs of sea then land, in base 36. Built by tools/build-land.mjs. */\nexport const LAND_W = ${W}, LAND_H = ${H};\nexport const LAND = '${runs.join(' ')}';\n`);
console.log('land share', (land / (W * H)).toFixed(2), 'runs', runs.length);
