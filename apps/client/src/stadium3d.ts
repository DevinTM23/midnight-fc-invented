import * as THREE from 'three';
import { earth, SPACE } from './earth3d.ts';
import type { Ground } from './stadiums.ts';
import { buildTown } from './town3d.ts';

/** Seconds spent over the town before the stadium pass begins. */
const TOWN = 2.2;
/** The whole journey in seconds: space, town, stadium, pitch. */
export const FLIGHT = SPACE + TOWN + 3.3;
export { SPACE };
const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const rnd = (i: number) => { const s = Math.sin(i * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const SEG = 120;

export function stadium(canvas: HTMLCanvasElement, s: Ground) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a1030); scene.fog = new THREE.Fog(0x131c40, 420, 1250);
  const cam = new THREE.PerspectiveCamera(50, 1, 0.2, 1800);
  scene.add(new THREE.HemisphereLight(0xc8d8ff, 0x40503c, 2.0));
  const sun = new THREE.DirectionalLight(0xfff0d0, 1.6); sun.position.set(-80, 140, 90); scene.add(sun);
  const lam = (color: THREE.ColorRepresentation, more: object = {}) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide, flatShading: true, ...more });
  const add = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); scene.add(o); return o; };
  const box = (w: number, h: number, d: number, c: THREE.ColorRepresentation, x: number, y: number, z: number) => add(new THREE.BoxGeometry(w, h, d), lam(c), x, y, z);

  /** A point on the stadium outline, pushed out by `off` metres. */
  const outline = (a: number): [number, number] => { const c = Math.cos(a), z = Math.sin(a), p = 2 / s.corner; return [s.size[0] * Math.sign(c) * Math.abs(c) ** p, s.size[1] * Math.sign(z) * Math.abs(z) ** p]; };
  // Even steps along the outline; plain angles would bunch up in squarer corners.
  const angles: number[] = []; { const fine = 4000, dist = [0]; for (let i = 1; i <= fine; i++) { const [x, z] = outline((i / fine) * Math.PI * 2), [px, pz] = outline(((i - 1) / fine) * Math.PI * 2); dist.push(dist[i - 1]! + Math.hypot(x - px, z - pz)); } for (let i = 0, j = 0; i <= SEG * 4; i++) { while (j < fine && dist[j]! < (dist[fine]! * i) / (SEG * 4)) j++; angles.push((j / fine) * Math.PI * 2); } }
  const angleAt = (k: number) => { const f = (((k % 1) + 1) % 1) * SEG * 4, i = Math.floor(f); return mix(angles[i]!, angles[i + 1] ?? angles[i]!, f - i); };
  const rim = (k: number, off: number): [number, number] => { const a = angleAt(k), c = Math.cos(a), z = Math.sin(a), p = 2 / s.corner; return [(s.size[0] + off) * Math.sign(c) * Math.abs(c) ** p, (s.size[1] + off) * Math.sign(z) * Math.abs(z) ** p]; };
  /** A band around the ground between two outlines. Color per tile, or null to leave a gap. */
  const band = (o0: number, y0: number | ((k: number) => number), o1: number, y1: number | ((k: number) => number), color: (i: number, j: number) => THREE.ColorRepresentation | null, rows = 1, material?: THREE.Material) => {
    const pos: number[] = [], col: number[] = [], c = new THREE.Color(), h = (y: number | ((k: number) => number), k: number) => (typeof y === 'number' ? y : y(k));
    for (let j = 0; j < rows; j++) for (let i = 0; i < SEG; i++) {
      const tint = color(i, j); if (tint === null) continue;
      c.set(tint);
      const pt = (ii: number, jj: number) => { const k = ii / SEG, f = jj / rows, [x, z] = rim(k, mix(o0, o1, f)); return [x, mix(h(y0, k), h(y1, k), f), z]; };
      const a = pt(i, j), b = pt(i + 1, j), d = pt(i, j + 1), e = pt(i + 1, j + 1);
      pos.push(...a, ...b, ...d, ...b, ...e, ...d); for (let n = 0; n < 6; n++) col.push(c.r, c.g, c.b);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    return add(g, material ?? lam(0xffffff, { vertexColors: true }));
  };

  const has = (x: string) => !!s.extras?.includes(x), shade = (c: string, k: number) => `#${new THREE.Color(c).multiplyScalar(k).getHexString()}`;
  /** Four separate stands leave the corners open. */
  const split = s.skin === 'stands' && !has('corners'), gap = (i: number) => { if (!split) return false; const [x, z] = rim((i + 0.5) / SEG, 0); return Math.abs(x) > s.size[0] * 0.87 && Math.abs(z) > s.size[1] * 0.8; };
  const planet = earth(s.at[0], s.at[1], s.glow), town = buildTown(scene, s.town, 132), plinth = add(new THREE.CircleGeometry(122, 48), lam(0x39435a), 0, 0.05, 0); plinth.rotation.x = -Math.PI / 2; plinth.scale.x = 1.18;

  const dummy = new THREE.Object3D(), tint = new THREE.Color();
  // Pitch
  for (let i = 0; i < 15; i++) add(new THREE.PlaneGeometry(7, 68), new THREE.MeshLambertMaterial({ color: i % 2 ? 0x37a457 : 0x2e9049 }), -49 + i * 7, 0.12, 0).rotation.x = -Math.PI / 2;
  const chalk = (w: number, d: number, x: number, z: number) => { add(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0xf2fff2 }), x, 0.2, z).rotation.x = -Math.PI / 2; };
  chalk(105, 0.4, 0, -34); chalk(105, 0.4, 0, 34); for (const x of [-52.5, 0, 52.5]) chalk(0.4, 68, x, 0);
  for (const e of [-1, 1]) { chalk(0.4, 40, e * 36, 0); chalk(16.5, 0.4, e * 44.2, 20); chalk(16.5, 0.4, e * 44.2, -20); for (const z of [-3.7, 3.7]) box(0.25, 2.4, 0.25, 0xffffff, e * 52.5, 1.2, z); box(0.25, 0.25, 7.6, 0xffffff, e * 52.5, 2.4, 0); }
  const ring = add(new THREE.RingGeometry(9, 9.4, 40), new THREE.MeshBasicMaterial({ color: 0xf2fff2 }), 0, 0.2, 0); ring.rotation.x = -Math.PI / 2;

  // Stands, tier by tier, filled with fans
  const fans = ['#f1c29a', '#8a5a3a', '#e8e8f0', '#1b2350']; let off = 0, y = 1.5; const n = s.tiers.length;
  s.tiers.forEach((rise, t) => {
    const deep = rise * (1.25 - t * 0.12), rows = Math.max(4, Math.round(rise / 1.4)), working = s.skin === 'open' && t === n - 1;
    band(off, y, off + deep, y + rise * 0.85, (i, j) => { if (gap(i)) return null; const r = rnd(i * 13 + j * 71 + t * 997); if (i % 10 === 0) return '#3a3f52'; if (working && (i > 74 && i < 104)) return j % 2 ? '#8d8a84' : '#77746f'; return r < 0.5 ? s.seats[0] : r < 0.78 ? s.seats[1] : fans[Math.floor(r * 40) % 4]!; }, rows);
    off += deep; y += rise * 0.85;
    if (t < n - 1) { band(off, y, off - 1.2, y + 2, (i) => (gap(i) ? null : i % 3 ? s.glow : '#ffffff'), 1, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); y += 2; off -= 1.2; }
  });
  const top = y, out = off;
  if (s.skin === 'pylons' || has('kop')) { // One enormous terrace behind the goal, like the Yellow Wall
    const yellow = s.skin === 'pylons', rows = yellow ? 26 : Math.min(26, Math.floor((top - 1) / 1.3)), wallFans = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 1.5, 2), lam(0xffffff), rows * 38); let q = 0;
    for (let j = 0; j < rows; j++) for (let i = 0; i < 38; i++) { dummy.position.set(-(s.size[0] + 1) - j * 1.35, 2.5 + j * 1.3, (i - 18.5) * 2.2); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); wallFans.setMatrixAt(q, dummy.matrix); wallFans.setColorAt(q++, tint.set(rnd(q) < 0.82 ? (yellow ? '#ffe21a' : s.seats[0]) : yellow ? '#1c1c20' : s.seats[1])); }
    scene.add(wallFans);
  }
  const around = (count: number, extra: number, make: (x: number, z: number, i: number, turn: number) => void) => { for (let i = 0; i < count; i++) { const k = (i + 0.5) / count, [x, z] = rim(k, extra), [x2, z2] = rim(k + 0.002, extra); make(x, z, i, Math.atan2(x2 - x, z2 - z)); } };
  const roof = (inner: number, yi: number | ((k: number) => number), outer: number, yo: number | ((k: number) => number), a: string, b: string) => band(inner, yi, outer, yo, (i, j) => ((i + j) % 2 ? a : b), 3);
  const facade = (color: (i: number, j: number) => string | null, rows: number, bulge = 0, basic = false) => { const m = basic ? new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }) : undefined; if (bulge) { band(out + 2, 0, out + 2 + bulge, top * 0.5, color, rows / 2, m); band(out + 2 + bulge, top * 0.5, out + 1, top + 3, (i, j) => color(i, j + rows / 2), rows / 2, m); } else band(out + 2, 0, out + 2, top + 1, color, rows, m); };

  /** A tall mast with a bank of lights that faces the pitch. */
  const lamp = (x: number, z: number, h: number) => { add(new THREE.CylinderGeometry(0.6, 1.5, h, 8), lam('#c8d0d8'), x, h / 2, z); const p = add(new THREE.BoxGeometry(11, 6.5, 1), new THREE.MeshBasicMaterial({ color: 0xfffbe0 }), x, h, z); p.lookAt(0, 0, 0); };
  /** A steel arch along the length of the ground. */
  const hoop = (half: number, rise: number, z: number, r: number, c: string, lean: number) => { const pts = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI, y = Math.sin(a) * rise; return new THREE.Vector3(Math.cos(a) * half, y, z + y * lean); }); add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 50, r, 6), lam(c)); };

  switch (s.skin) {
    case 'glass': // curved glass, dipping roof line, red murals
      facade((i, j) => (i % 15 < 6 && j > 0 && j < 4 ? s.trim ?? '#b5202c' : (i + j) % 2 ? '#93a7b4' : '#6f8593'), 6, 4);
      roof(8, (k) => top + 5 + Math.cos(k * Math.PI * 4) * -3, out + 7, (k) => top + 1 + Math.cos(k * Math.PI * 4) * -4, '#dfe6ea', '#cdd6dc'); break;
    case 'masts': // tall masts and cables holding the roof, spiral ramps
      facade((i, j) => (j % 3 === 0 ? s.trim ?? '#5fb4e8' : (i + j) % 2 ? '#c3cdd4' : '#aab6bf'), 6);
      roof(9, top + 6, out + 5, top + 2, '#e6ecf0', '#d3dce2');
      around(12, out + 12, (x, z) => { const h = top + 34, m = box(1.1, h, 1.1, '#f4f7fa', x, h / 2, z); m.lookAt(0, h / 2, 0); const g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, h, z), new THREE.Vector3(x * 0.62, top + 6, z * 0.62), new THREE.Vector3(x, h, z), new THREE.Vector3(x * 0.8, top + 4, z * 0.8)]); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xdfefff }))); });
      around(8, out + 6, (x, z) => { add(new THREE.CylinderGeometry(5, 5, top, 14), lam('#a9b6c0'), x, top / 2, z); }); break;
    case 'louvers': // steel bands that wrap the whole building
      facade((i, j) => ['#eef2f6', '#8e9aa6', '#cfd7df', '#6f7b88'][(j + Math.floor((i + j * 3) / 24)) % 4]!, 16, 9);
      roof(6, top + 7, out + 8, top + 5, '#dde4ea', '#c6d0d9'); break;
    case 'open': // the great open bowl, still being finished, with cranes over it
      facade((i, j) => (i % 4 === 0 || j % 3 === 0 ? '#c2b9aa' : '#4a4640'), 9);
      for (const [x, z, h] of [[-96, 70, 78], [92, -76, 88], [104, 62, 72]] as const) { box(1.8, h, 1.8, '#f2b92c', x, h / 2, z); const arm = box(62, 1.4, 1.4, '#f2b92c', x * 0.78, h - 2, z * 0.9); arm.rotation.y = Math.atan2(z, -x); box(5, 4, 4, '#55585e', x * 1.13, h - 4, z * 1.1); } break;
    case 'towers': // eleven round towers, wrapped ramps, red roof girders
      facade((i, j) => (j % 2 ? '#c4beb3' : '#7f7a72'), 18);
      around(11, out + 5, (x, z, i) => { const big = i % 3 === 0, h = top + (big ? 20 : 4); add(new THREE.CylinderGeometry(5.4, 5.4, h, 18), lam('#d2ccc0'), x, h / 2, z); for (let r = 0; r < 7; r++) add(new THREE.CylinderGeometry(5.7, 5.7, 0.8, 18), lam('#8b857b'), x, 3 + r * (h / 7), z); });
      roof(8, top + 12, out + 4, top + 12, '#cfd6da', '#bcc5ca');
      for (const e of [-1, 1]) { box((out + s.size[0]) * 2 + 14, 5, 4, '#c8262e', 0, top + 17, e * (s.size[1] + out * 0.72)); box(4, 5, (out + s.size[1]) * 2 + 10, '#c8262e', e * (s.size[0] + out * 0.72), top + 17, 0); } break;
    case 'frame': // low open ring with a track, raking struts and a steel roof
      facade((i, j) => (i % 3 === 0 ? '#b0aa9f' : j === 5 ? s.trim ?? '#27a0e0' : null), 6);
      around(56, out + 9, (x, z) => { const m = box(1.2, top + 10, 1.2, '#bdb7ab', x * 0.97, (top + 6) / 2, z * 0.97); m.lookAt(x * 0.4, top * 1.6, z * 0.4); });
      roof(14, top + 9, out + 8, top + 8, '#8fa3ad', '#73878f'); break;
    case 'panels': // glowing quilted cushions
      { const [a, b, c] = s.trim ? [s.trim, shade(s.trim, 1.5), shade(s.trim, 0.6)] : ['#ff2a44', '#ff6b7c', '#c80f28']; facade((i, j) => ((i + j) % 2 ? a! : j % 4 === 1 ? b! : c!), 14, 11, true); }
      roof(7, top + 6, out + 9, top + 4, '#f2f2f4', '#e0d4d8'); break;
    case 'pylons': { // eight yellow pylons and trusses over a box of four stands
      facade((i, j) => (j > 5 ? '#f3d71c' : (i + j) % 2 ? '#686c73' : '#53565c'), 8);
      roof(5, top + 5, out + 4, top + 7, '#d9dde0', '#c4c9cd');
      const X = s.size[0] + out * 0.72, Z = s.size[1] + out + 5;
      for (const [x, z] of [[-X, -Z], [X, -Z], [-X, Z], [X, Z], [-34, -Z], [34, -Z], [-34, Z], [34, Z]] as const) { const h = top + 32; for (const d of [-1.6, 1.6]) box(1.3, h, 1.3, '#ffdf1f', x + d, h / 2, z); for (let r = 0; r < 6; r++) box(4.4, 0.8, 0.9, '#ffdf1f', x, top + 2 + r * 5.4, z); const cable = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, h, z), new THREE.Vector3(x * 0.8, top + 6, z * 0.62), new THREE.Vector3(x, h, z), new THREE.Vector3(x * 0.6, top + 6, z * 0.8)]); scene.add(new THREE.LineSegments(cable, new THREE.LineBasicMaterial({ color: 0xffe860 }))); } break; }
    case 'fins': // concrete blades rising to a thin roof with a ring of lights
      facade((i, j) => (j === 3 ? s.trim ?? '#2a3a80' : '#4d4a45'), 7);
      around(50, out + 5, (x, z, _i, turn) => { const m = box(1.1, top + 10, 9, '#cfc6b6', x, (top + 8) / 2, z); m.rotation.y = turn + Math.PI / 2; });
      roof(9, top + 7, out + 6, top + 9, '#d8d0c2', '#c6bdae'); band(9, top + 6.4, 11, top + 6.4, () => '#fffbe0', 1, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); break;
    case 'wave': { // a great white shell that rises and falls
      const roll = (h: number, amp: number) => (k: number) => h + Math.cos(k * Math.PI * 4) * -amp;
      band(out + 9, (k) => 4 + Math.cos(k * Math.PI * 4) * -3, out + 12, roll(top + 2, 7), (i, j) => ((i + j) % 2 ? '#ffffff' : '#dde7ee'), 7);
      band(out + 12, roll(top + 2, 7), 9, roll(top + 11, 8), (i, j) => ((i + j) % 2 ? '#fbfdff' : '#e3ecf2'), 6); break; }
    case 'canopy': // a slim white canopy on columns, palms all around
      facade((i, j) => (j === 0 ? s.trim ?? '#f7a6c6' : i % 4 === 0 ? '#ffffff' : '#3d3a44'), 5);
      roof(4, top + 11, out + 13, top + 8, '#ffffff', '#f3e9ee');
      around(26, out + 11, (x, z) => { box(0.9, top + 9, 0.9, '#ffffff', x, (top + 9) / 2, z); });
      if (!s.extras) around(44, out + 27, (x, z, i) => { const h = 10 + rnd(i) * 5; box(0.7, h, 0.7, '#7a5a3c', x, h / 2, z); for (let q = 0; q < 6; q++) { const leaf = box(6, 0.35, 1.2, '#3f9b56', x + Math.cos(q) * 2.4, h, z + Math.sin(q) * 2.4); leaf.rotation.set(0, -q, -0.35); } }); break;
    case 'skyline': // steep black stands, gold trim, downtown behind
      facade((i, j) => (j === 4 ? s.trim ?? '#d8b24c' : (i + j) % 2 ? '#3d3e44' : '#2b2c31'), 5);
      roof(5, top + 8, out + 6, top + 11, '#e6e6e8', '#cfcfd3'); around(30, out + 5, (x, z) => { box(0.8, top + 9, 0.8, '#1f2024', x, (top + 9) / 2, z); }); break;
    case 'stands': { // four stands with their own roofs, open corners and floodlight towers
      band(out + 2, 0, out + 2, top + 3, (i, j) => (gap(i) ? null : j === 5 ? s.trim! : (i + j) % 2 ? s.wall : shade(s.wall, 0.82)), 7);
      band(9, top + 6, out + 4, top + 4, (i, j) => (gap(i) ? null : (i + j) % 2 ? '#d8dde2' : '#c2c9d0'), 3); band(9, top + 4.6, 9, top + 6.2, (i) => (gap(i) ? null : s.trim!), 1);
      if (split) for (const a of [-1, 1]) for (const b of [-1, 1]) lamp(a * (s.size[0] + out * 0.62), b * (s.size[1] + out * 0.62), top + 26);
      else for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * (s.size[0] + out * 0.9), z = b * (s.size[1] + out * 0.9), h = top + 22; box(9, h, 9, shade(s.wall, 0.9), x, h / 2, z); for (let y = 6; y < h; y += 8) add(new THREE.BoxGeometry(9.4, 1.2, 9.4), new THREE.MeshBasicMaterial({ color: s.glow }), x, y, z); } break; }
    case 'bowl': // one smooth bowl, a pale ring roof and a lit club stripe
      facade((i, j) => (j === 5 ? s.trim! : i % 6 === 0 ? shade(s.wall, 0.6) : (i + j) % 2 ? s.wall : shade(s.wall, 0.88)), 8, 4);
      roof(8, top + 6, out + 7, top + 4, '#e2e7ec', '#cdd4db'); band(out + 7.2, top + 2.6, out + 7.2, top + 4.2, () => s.glow, 1, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); break;
    case 'terrace': // an open concrete bowl under tall floodlights, with a roof over the main stand only
      facade((i, j) => (i % 4 === 0 ? '#d0c8b8' : j % 3 === 2 ? s.trim! : shade(s.wall, 0.7)), 6);
      band(4, top + 9, out + 5, top + 7, (i, j) => { const [, z] = rim((i + 0.5) / SEG, 0); return z < -s.size[1] * 0.86 ? ((i + j) % 2 ? '#e0e4e8' : '#c8ced4') : null; }, 3);
      for (const a of [-1, 1]) for (const b of [-1, 1]) lamp(a * (s.size[0] + out + 4) * 0.86, b * (s.size[1] + out + 4) * 0.86, top + 34); break;
    case 'cable': { // a spoked wheel of cables with a pale membrane between
      facade((i, j) => (j === 4 ? s.trim! : i % 3 === 0 ? '#e8ecf0' : shade(s.wall, 0.75)), 7);
      band(12, top + 5, out + 8, top + 9, (i, j) => (i % 4 === 0 ? '#aab6c0' : (i + j) % 2 ? '#fafcfe' : '#e4eaf0'), 4);
      around(30, out + 9, (x, z) => { const h = top + 17; box(0.9, h, 0.9, '#f0f4f8', x, h / 2, z); const [ix, iz] = [x * 0.66, z * 0.66]; scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x, h, z), new THREE.Vector3(ix, top + 6, iz)]), new THREE.LineBasicMaterial({ color: 0xf0f6ff }))); }); break; }
    case 'arches': // two long steel arches carrying the side roofs
      facade((i, j) => (i % 5 === 0 ? '#e8ecf0' : j === 0 ? s.trim! : (i + j) % 2 ? s.wall : shade(s.wall, 0.8)), 6, 3);
      band(7, (k) => top + 7 + Math.abs(rim(k, 0)[1]) / s.size[1] * 5, out + 6, top + 4, (i, j) => { const [x] = rim((i + 0.5) / SEG, 0); return Math.abs(x) > s.size[0] * 0.93 ? null : (i + j) % 2 ? '#f0f4f8' : '#d6dee6'; }, 4);
      for (const e of [-1, 1]) hoop(s.size[0] + out * 0.7, top + 30, e * (s.size[1] + 6), 1.4, '#f4f8fc', e * 0.12); break;
    case 'arcs': // curved white stands of different heights
      facade((i, j) => (j === 5 ? s.trim! : (i + j) % 2 ? '#e8eef2' : '#c4d0d8'), 7, 3);
      band(8, (k) => top + 6 + Math.abs(rim(k, 0)[1]) / s.size[1] * 9, out + 7, top + 2, (i, j) => ((i + j) % 2 ? '#ffffff' : '#dfe8ee'), 5);
      for (const e of [-1, 1]) hoop(s.size[0] + out * 0.5, top + 26, e * (s.size[1] + out * 0.4), 1.1, '#ffffff', 0); break;
    case 'lattice': // a woven skin of slanted panels, lit from within
      facade((i, j) => ((i + j * 2) % 8 < 2 || (i - j * 2 + 80) % 8 < 2 ? s.trim! : shade(s.trim!, 0.42)), 12, 7);
      roof(8, top + 6, out + 8, top + 4, '#eef2f5', '#d5dce3'); break;
    case 'dome': // a great roof that slides open over the pitch
      facade((i, j) => (j === 6 ? s.trim! : i % 7 === 0 ? '#eef2f6' : (i + j) % 2 ? '#7c8c9c' : '#94a4b4'), 9, 6);
      band(-20, top + 21, out + 9, top + 5, (i, j) => (i % 10 === 0 ? '#8a98a6' : (i + j) % 2 ? '#eef2f6' : '#d4dce4'), 7); band(-20, top + 20.6, -18.5, top + 20.6, () => '#fffbe0', 1, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); break;
    case 'floating': // a thin flat disc held above the stands by slim needles
      facade((i, j) => (i % 3 === 0 ? '#d8dee4' : j % 2 ? '#5a6674' : '#727e8c'), 6);
      band(12, top + 11, out + 15, top + 12, (i, j) => ((i + j) % 2 ? '#e8edf2' : '#d2dae2'), 4); band(out + 15, top + 10.6, out + 15, top + 12.4, () => s.glow, 1, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      around(18, out + 11, (x, z) => { const h = top + 30; add(new THREE.CylinderGeometry(0.2, 0.9, h, 8), lam('#f4f8fc'), x, h / 2, z); }); break;
    case 'colonnade': // tall stone columns all the way round
      band(out + 1, 0, out + 1, top + 1, (i, j) => (j % 3 === 2 ? '#8c8474' : '#5c574e'), 6); around(64, out + 6, (x, z) => { box(1.8, top + 5, 1.8, '#d8ccb4', x, (top + 5) / 2, z); });
      band(out + 1, top + 5, out + 8, top + 5, () => '#e4d8c0'); band(out + 8, top + 3, out + 8, top + 7, () => '#d8ccb4'); roof(12, top + 9, out + 7, top + 7, '#e8ecee', '#d4dadd'); break;
    case 'eaves': // layered timber eaves planted with greenery
      for (let t = 0; t < 4; t++) { const h = 5 + (t * top) / 4; band(out + 1, h, out + 10 - t, h + 1.6, (i) => (i % 2 ? '#c89c68' : '#a87c4c'), 2); band(out + 9 - t, h + 1.6, out + 10 - t, h + 3, (i) => (i % 3 ? '#4a8a4c' : '#6aa85a')); }
      band(out + 2, 0, out + 2, top + 2, (i) => (i % 3 ? '#4c443c' : '#ffdf9c'), 6); roof(9, top + 9, out + 9, top + 6, '#f0ece4', '#d8cfc0'); break;
    case 'mosaic': // a round pot in earth and fire colors
      facade((i, j) => ['#8a4a28', '#b86a34', '#d89048', '#6a3820', '#c87c3c', '#e8a860'][Math.floor(rnd(i * 7 + j * 131) * 6)]!, 16, 13);
      band(out + 14, top * 0.5 - 1, out + 14, top * 0.5 + 0.4, () => '#ffb050', 1, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); roof(10, top + 7, out + 5, top + 4, '#e0c8a0', '#c8ac80'); break;
  }
  if (has('arch')) { hoop(s.size[0] + out * 0.9, top + 74, -(s.size[1] + out * 0.5), 2.2, '#ffffff', -0.22); hoop(s.size[0] + out * 0.9, top + 71, -(s.size[1] + out * 0.5) + 2, 1.2, '#dfe8f0', -0.22); }
  if (has('tower')) { const x = 6, z = -(s.size[1] + out + 9), h = top + 46; box(7, h, 7, '#e4dccc', x, h / 2, z); for (let y = 8; y < h; y += 9) box(8, 0.8, 8, '#b8ac98', x, y, z); box(10, 4, 10, '#d4cab8', x, h, z); add(new THREE.BoxGeometry(10.4, 1, 10.4), new THREE.MeshBasicMaterial({ color: s.glow }), x, h - 3, z); }
  if (has('palms')) around(40, out + 24, (x, z, i) => { const h = 10 + rnd(i) * 5; box(0.7, h, 0.7, '#7a5a3c', x, h / 2, z); for (let q = 0; q < 6; q++) box(6, 0.35, 1.2, '#3f9b56', x + Math.cos(q) * 2.4, h, z + Math.sin(q) * 2.4).rotation.set(0, -q, -0.35); });
  if (has('track')) { band(-9, 0.14, -1, 0.14, (_i, j) => (j % 2 ? '#c0553c' : '#b04a34'), 6); }
  // Floodlights around the inner roof edge
  const bare = s.skin === 'open' || s.skin === 'terrace';
  if (s.skin !== 'terrace') around(36, s.skin === 'open' ? out : 9.5, (x, z, i) => { if (gap(Math.floor(((i + 0.5) / 36) * SEG))) return; add(new THREE.BoxGeometry(2.4, 0.9, 0.9), new THREE.MeshBasicMaterial({ color: 0xfffbe0 }), x, bare ? top + 2 : top + 4.6, z); });
  // Sweeping beams in club colors
  const beams = [0, 1, 2, 3].map((i) => { const g = new THREE.ConeGeometry(9, 150, 14, 1, true); g.translate(0, 75, 0); g.rotateX(0); const b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: s.glow, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); b.position.set((i % 2 ? 1 : -1) * (s.size[0] + out + 14), 0, (i > 1 ? 1 : -1) * (s.size[1] + out + 14)); b.rotation.order = 'YXZ'; scene.add(b); return b; });
  // Camera flashes in the crowd
  const flash = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), 90); scene.add(flash);

  const reach = Math.max(s.size[0], s.size[1]) + out, eye = new THREE.Vector3(), look = new THREE.Vector3(), HIGH = new THREE.Vector3(), WAY = new THREE.Vector3();
  return {
    resize() { const w = innerWidth, h = innerHeight, k = Math.max(1, Math.min(w, h) / 760); gl.setSize(Math.ceil(w / k), Math.ceil(h / k), false); cam.aspect = w / h; cam.fov = w < h ? 74 : 50; cam.updateProjectionMatrix(); },
    draw(clock: number) {
      if (clock < SPACE) { planet.draw(cam, clock); gl.render(planet.scene, cam); return; }
      const above = clock - SPACE, t = Math.max(0, above - TOWN * 0.68);
      if (cam.near !== 0.2) { cam.near = 0.2; cam.far = 1800; cam.updateProjectionMatrix(); }
      const orbit = 0.78 + t * 0.4, away = mix(reach * 2.15, reach * 1.55, smooth(t / 1.7)), dive = smooth((t - 1.55) / 1.35), settle = smooth((t - 2.5) / 1.5);
      eye.set(Math.cos(orbit) * away * 1.1, mix(top + 78, top + 40, smooth(t / 1.8)), Math.sin(orbit) * away);
      eye.lerp(new THREE.Vector3(Math.cos(orbit) * reach * 0.42, top + 22, Math.sin(orbit) * reach * 0.42), dive);
      eye.lerp(new THREE.Vector3(-34 + settle * 5, 3.4, 15), settle);
      look.set(0, mix(top * 0.45, 0, dive), 0).lerp(new THREE.Vector3(50, top * 0.52, -18), settle);
      // Fall out of the clouds straight above the town, then level off into the pass around the ground
      // By way of the landmark, which passes close by with the stadium behind it.
      const fall = smooth(above / (TOWN * 0.62)), leave = smooth((above - TOWN * 0.5) / (TOWN * 0.75));
      if (leave < 1) { WAY.set(mix(150, 212, fall), mix(820, 104, fall), mix(170, 268, fall)); eye.lerpVectors(WAY, HIGH.copy(eye), leave); WAY.set(mix(120, 104, fall), mix(0, 34, fall), mix(128, 118, fall)); look.lerpVectors(WAY, HIGH.copy(look), leave); }
      town.move(clock);
      cam.position.copy(eye); cam.lookAt(look);
      beams.forEach((b, i) => { b.rotation.set(0.42 + Math.sin(t * 1.4 + i) * 0.16, i * 1.57 + Math.sin(t * 0.9 + i * 2) * 0.7, 0); (b.material as THREE.MeshBasicMaterial).opacity = 0.11 * (1 - settle * 0.6); });
      const beat = Math.floor(t * 9);
      for (let i = 0; i < 90; i++) { const r = rnd(i + beat * 131), depth = 0.1 + 0.8 * rnd(i * 3 + beat), [x, z] = rim(r, out * depth); dummy.position.set(x, 3 + (top - 4) * depth, z); dummy.scale.setScalar(rnd(i * 7 + beat) > 0.5 ? 0.9 : 0.001); dummy.updateMatrix(); flash.setMatrixAt(i, dummy.matrix); }
      flash.instanceMatrix.needsUpdate = true;
      gl.render(scene, cam);
    },
    dispose() { for (const part of [scene, planet.scene]) part.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Points) { o.geometry.dispose(); for (const m of [o.material].flat()) { (m as THREE.MeshLambertMaterial).map?.dispose(); (m as THREE.Material).dispose(); } } }); gl.dispose(); gl.forceContextLoss(); },
  };
}
