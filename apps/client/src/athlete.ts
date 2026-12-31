import * as THREE from 'three';

/** How one player looks in 3D. */
export interface Dress { shirt: string; shorts: string; skin: string; hair: string; /** Hairstyle index from faces.ts. */ style?: number; name?: string; number?: number | null; /** The player's own drawn face, for the front of the head. */ face?: HTMLCanvasElement }
/** Joints: index 0 is the player's right side, 1 their left. They face +x. */
export interface Figure { root: THREE.Group; body: THREE.Group; chest: THREE.Object3D; head: THREE.Object3D; shoulders: THREE.Object3D[]; elbows: THREE.Object3D[]; hands: THREE.Object3D[]; hips: THREE.Object3D[]; knees: THREE.Object3D[]; ankles: THREE.Object3D[]; joints: THREE.Object3D[]; touch: [THREE.Object3D, number, number, number][]; /** Hands are carrying weight, as in a push-up. */ press: boolean; last: { t: number; turns: THREE.Quaternion[] } | null }

export const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const side = (i: number) => (i ? 1 : -1);
const HIP = 0.92, THIGH = 0.43, SHIN = 0.42;

const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as [number, number, number];
const tone = (c: string, k: number) => `rgb(${rgb(c).map((v) => Math.round(k > 1 ? v + (255 - v) * (k - 1) : v * k)).join(',')})`;
const light = (c: string) => { const [r, g, b] = rgb(c); return r * 0.3 + g * 0.59 + b * 0.11; };
const hash = (t: string) => { let h = 11; for (const c of t) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const cloth = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** Soft creases, so that fabric does not look like plastic. */
const creases = (g: CanvasRenderingContext2D, w: number, h: number, n: number, seed: number) => { const r = (i: number) => { const s = Math.sin((i + seed) * 57.3) * 43758.5; return s - Math.floor(s); }; g.lineCap = 'round'; g.filter = 'blur(3px)'; for (let i = 0; i < n; i++) { const x = r(i) * w, y = h * (0.25 + r(i + 50) * 0.8), dx = (r(i + 90) - 0.5) * w * 0.12, dy = h * (0.1 + r(i + 130) * 0.16); g.lineWidth = 3 + r(i + 7) * 5; g.strokeStyle = 'rgba(0,0,0,.17)'; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx, y + dy * 0.4, x + dx * 0.4, y + dy); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(x + 5, y); g.quadraticCurveTo(x + dx + 5, y + dy * 0.4, x + dx * 0.4 + 5, y + dy); g.stroke(); } g.filter = 'none'; };

/** The whole shirt laid flat: a quarter of the way across is the chest, three quarters is the back. */
function shirtCloth(d: Dress) {
  return cloth(512, 256, (g) => {
    const W = 512, H = 256, ink = light(d.shirt) > 140 ? '#15151c' : '#ffffff', design = hash(d.shirt + d.shorts) % 5, second = d.shorts === d.shirt ? tone(d.shirt, 0.72) : d.shorts;
    g.fillStyle = d.shirt; g.fillRect(0, 0, W, H);
    // A quiet pattern in the shirt's own color, different for each kit
    g.fillStyle = tone(d.shirt, light(d.shirt) > 60 ? 0.86 : 1.13);
    if (design === 0) for (let x = 0; x < W; x += 32) g.fillRect(x, 0, 16, H); else if (design === 1) for (let y = 0; y < H; y += 28) g.fillRect(0, y, W, 12);
    else if (design === 2) for (let x = -H; x < W; x += 36) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 12, 0); g.lineTo(x + 12 + H * 0.6, H); g.lineTo(x + H * 0.6, H); g.fill(); }
    else if (design === 3) { const f = g.createLinearGradient(0, 40, 0, H); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = f; g.fillRect(0, 0, W, H); } else for (let x = 0; x < W; x += 24) for (let y = 0; y < H; y += 24) if ((x + y) % 48 === 0) g.fillRect(x, y, 24, 24);
    // Side panels and hem in the second color
    g.fillStyle = second; for (const x of [0, W / 2, W]) g.fillRect(x - 9, 74, 18, H); g.fillRect(0, H - 7, W, 7);
    creases(g, W, H, 34, hash(d.name ?? 'x') % 97);
    g.fillStyle = ink; g.textAlign = 'center'; g.font = '800 40px sans-serif'; g.fillText(String(d.number ?? ''), W * 0.25, 152);
    g.beginPath(); g.arc(W * 0.25 + 38, 88, 8, 0, 7); g.fill(); g.fillStyle = second; g.beginPath(); g.arc(W * 0.25 + 38, 88, 5, 0, 7); g.fill();
    g.fillStyle = ink; g.font = '700 21px sans-serif'; g.fillText((d.name ?? '').toUpperCase(), W * 0.75, 82, 112); g.font = '800 92px sans-serif'; g.fillText(String(d.number ?? ''), W * 0.75, 170);
  });
}
/** One slice through a shape: height, depth front to back, width side to side, and where its middle sits. */
type Slice = readonly [y: number, deep: number, wide: number, forward?: number, sideways?: number];
/** Skins a stack of slices. `square` above 2 makes them boxier than an ellipse, and `loose` ripples the surface like cloth. */
function loft(slices: readonly Slice[], around: number, square = 2, loose = 0, rows = 3): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], index: number[] = [], line: Slice[] = [];
  for (let i = 0; i < slices.length - 1; i++) for (let r = 0; r < rows; r++) { const at = (k: number) => { const get = (q: number) => slices[Math.min(slices.length - 1, Math.max(0, q))]![k] ?? 0, [a, b, c, e] = [get(i - 1), get(i), get(i + 1), get(i + 2)], t = r / rows; return k === 0 ? mix(b, c, t) : 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t * t * t); }; line.push([at(0), at(1), at(2), at(3), at(4)]); }
  const end = slices.at(-1)!; line.push([end[0], end[1], end[2], end[3] ?? 0, end[4] ?? 0]);
  line.forEach(([y, deep, wide, fx = 0, fz = 0], j) => { for (let i = 0; i <= around; i++) { const u = i / around, a = Math.PI / 2 - u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), p = 2 / square, k = 1 + loose * (Math.sin(a * 5 + y * 31) * 0.55 + Math.sin(a * 9 - y * 47) * 0.45); pos.push(fx + deep * k * Math.sign(c) * Math.abs(c) ** p, y, fz + wide * k * Math.sign(s) * Math.abs(s) ** p); uv.push(u, 1 - j / (line.length - 1)); } });
  for (let j = 0; j < line.length - 1; j++) for (let i = 0; i < around; i++) { const a = j * (around + 1) + i, b = a + around + 1; if (slices[0]![0] > end[0]) index.push(a, b, a + 1, a + 1, b, b + 1); else index.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  // Join the shading where the two edges meet
  const n = g.getAttribute('normal') as THREE.BufferAttribute, v = new THREE.Vector3(), w = new THREE.Vector3(); for (let j = 0; j < line.length; j++) { const a = j * (around + 1), b = a + around; v.fromBufferAttribute(n, a).add(w.fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  return g;
}
const BOOTS = ['#ff5a2a', '#f4f6f8', '#c8f03a', '#ff3d8b', '#1b1b22', '#35c8f0', '#ffd23f'];

/** A footballer in a loose shirt, shorts, socks and boots, with elbows, wrists, knees and ankles. `fine` adds fingers, ears and smoother cloth for close-ups. */
export function figure(d: Dress, fine = true): Figure {
  const root = new THREE.Group(), body = new THREE.Group(), n = fine ? 28 : 14, m = fine ? 18 : 10, rows = fine ? 4 : 2; root.add(body);
  const std = (color: string, roughness = 0.9, more: object = {}) => new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide, ...more });
  const put = (p: THREE.Object3D, g: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(g, mat); o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.castShadow = true; o.receiveShadow = fine; p.add(o); return o; };
  const joint = (p: THREE.Object3D, x: number, y: number, z: number) => { const j = new THREE.Object3D(); j.position.set(x, y, z); p.add(j); return j; };
  const second = d.shorts === d.shirt ? tone(d.shirt, 0.72) : d.shorts, contrast = light(d.shorts) > 140 ? tone(d.shirt === d.shorts ? '#8a8f98' : d.shirt, light(d.shirt) > 200 ? 0.5 : 1) : light(d.shirt) - light(d.shorts) > 60 ? d.shirt : '#f2f2f2';
  const skin = std(d.skin, 0.58), jersey = std('#ffffff', 0.88, { map: shirtCloth(d) }), hair = std(d.hair, 0.95), boot = std(BOOTS[hash(d.name ?? '') % BOOTS.length]!, 0.35), sole = std('#1a1a20', 0.6);
  const sleeve = std('#ffffff', 0.88, { map: cloth(128, 64, (g) => { g.fillStyle = d.shirt; g.fillRect(0, 0, 128, 64); creases(g, 128, 64, 9, 5); g.fillStyle = second; g.fillRect(0, 55, 128, 9); }) });
  const shorts = std('#ffffff', 0.9, { map: cloth(256, 128, (g) => { g.fillStyle = d.shorts; g.fillRect(0, 0, 256, 128); creases(g, 256, 128, 16, 21); g.fillStyle = contrast; for (const x of [0, 128, 256]) g.fillRect(x - 5, 0, 10, 128); g.fillRect(0, 121, 256, 7); }) });
  const waist = std(d.shorts), sock = std('#ffffff', 0.95, { map: cloth(64, 128, (g) => { g.fillStyle = d.shirt; g.fillRect(0, 0, 64, 128); g.fillStyle = second; g.fillRect(0, 0, 64, 17); g.fillRect(0, 25, 64, 6); g.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < 64; x += 4) g.fillRect(x, 0, 1.5, 128); }) });

  // Hips under the shirt, and the seat of the shorts
  put(body, loft([[HIP + 0.1, 0.1, 0.142], [HIP + 0.02, 0.116, 0.16], [HIP - 0.06, 0.118, 0.166], [HIP - 0.11, 0.09, 0.13], [HIP - 0.135, 0.02, 0.05]], n, 2.3, 0, rows), waist);
  const chest = joint(body, 0, HIP + 0.06, 0);
  // The shirt hangs from the shoulders, falls straight from the chest and flares a little at the hem
  put(chest, loft([[0.522, 0.056, 0.062, 0.004], [0.508, 0.064, 0.084, 0], [0.486, 0.078, 0.132, -0.004], [0.455, 0.096, 0.18, -0.002], [0.4, 0.118, 0.196, 0.004], [0.32, 0.13, 0.192, 0.01], [0.22, 0.126, 0.18, 0.008], [0.12, 0.122, 0.172, 0.004], [0.02, 0.127, 0.174, 0.002], [-0.08, 0.137, 0.184, 0], [-0.135, 0.142, 0.19, 0]], n, 2.35, 0.022, rows), jersey);
  // Collar and neck
  put(chest, new THREE.TorusGeometry(0.06, 0.0105, 8, n), std(second), 0.003, 0.521, 0, 0.98, 1.06, 1).rotation.set(Math.PI / 2, 0.14, 0);
  put(chest, loft([[0.68, 0.05, 0.048, 0.006], [0.6, 0.049, 0.05, 0.002], [0.54, 0.054, 0.062, -0.004], [0.5, 0.06, 0.085, -0.008]], m, 2, 0, rows), skin);
  const head = joint(chest, 0.012, 0.58, 0), style = d.style ?? 0;
  put(head, new THREE.SphereGeometry(0.108, 24, 18), skin, 0.004, 0.115, 0, 0.98, 1.18, 0.86); put(head, new THREE.SphereGeometry(0.07, 18, 12), skin, 0.03, 0.035, 0, 0.95, 0.8, 0.9);
  if (style !== 9) {
    // Hair with some texture to it, rougher for curls
    const big = style === 4 ? 1.32 : style === 3 || style === 10 ? 1.13 : style === 1 ? 1.03 : 1.08, rough = style === 4 || style === 3 ? 0.012 : style === 1 ? 0.001 : 0.005;
    const tuft = (g: THREE.BufferGeometry) => { const p = g.getAttribute('position') as THREE.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (Math.sin(x * 190 + z * 60) * Math.cos(z * 210 - y * 90)) * rough * 9; p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
    put(head, tuft(new THREE.SphereGeometry(0.108, 30, 18, 0, Math.PI * 2, 0, 1.2)), hair, -0.01, 0.122, 0, 1.0 * big, 1.18 * big, 0.88 * big).rotation.z = 0.34;
    put(head, tuft(new THREE.SphereGeometry(0.108, 22, 18, -1.42, 2.84, 0, 1.95)), hair, -0.01, 0.122, 0, 1.0 * big, 1.18 * big, 0.88 * big);
    if (style === 7 || style === 11 || style === 5) put(head, tuft(new THREE.SphereGeometry(0.09, 20, 14)), hair, -0.05, 0.05, 0, 0.7, 1.35, 1.05);
    if (style === 6) put(head, new THREE.SphereGeometry(0.042, 14, 10), hair, -0.09, 0.225, 0);
    if (style === 8) put(head, new THREE.BoxGeometry(0.2, 0.07, 0.035), hair, -0.015, 0.25, 0);
  }
  if (d.face) {
    // The drawn face wraps round the front of the head.
    const face = d.face, map = cloth(128, 128, (g) => { g.drawImage(face, 0, 0, 128, 128); g.globalCompositeOperation = 'destination-in'; g.filter = 'blur(7px)'; g.beginPath(); g.ellipse(64, 66, 50, 54, 0, 0, 7); g.fill(); });
    const f = new THREE.Mesh(new THREE.SphereGeometry(0.1095, 22, 16, Math.PI - 0.98, 1.96, 0.72, 1.72), new THREE.MeshStandardMaterial({ map, roughness: 0.58, transparent: true })); f.position.set(0.006, 0.112, 0); f.scale.set(1.0, 1.18, 0.88); head.add(f);
  }
  put(head, new THREE.ConeGeometry(0.017, 0.046, 10), skin, 0.115, 0.108, 0).rotation.z = -0.25;
  if (fine) for (const s of [-1, 1]) put(head, new THREE.SphereGeometry(0.024, 10, 8), skin, -0.008, 0.112, s * 0.094, 0.7, 1.25, 0.5);

  const shoulders: THREE.Object3D[] = [], elbows: THREE.Object3D[] = [], hands: THREE.Object3D[] = [], hips: THREE.Object3D[] = [], knees: THREE.Object3D[] = [], ankles: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const a = joint(chest, 0, 0.432, s * 0.176);
    // A loose sleeve that opens towards the elbow, over an arm with some muscle
    put(a, new THREE.SphereGeometry(0.07, m, 12), jersey.clone(), 0, 0, 0, 0.98, 0.95, 0.92); (a.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.map = null; (a.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>).material.color.set(d.shirt);
    put(a, loft([[0.03, 0.062, 0.05], [-0.02, 0.071, 0.063], [-0.09, 0.069, 0.064, 0, s * 0.004], [-0.16, 0.071, 0.067, 0, s * 0.006], [-0.205, 0.075, 0.071, 0, s * 0.007]], m, 2.2, 0.035, rows), sleeve);
    put(a, loft([[-0.02, 0.05, 0.045], [-0.12, 0.05, 0.046, 0.006], [-0.21, 0.043, 0.04, 0.003], [-0.285, 0.037, 0.038]], m, 2, 0, rows), skin);
    const e = joint(a, 0, -0.285, 0); put(e, new THREE.SphereGeometry(0.0385, m, 8), skin); put(e, loft([[0.01, 0.036, 0.037], [-0.06, 0.041, 0.043, 0.003], [-0.14, 0.036, 0.034], [-0.22, 0.026, 0.022], [-0.26, 0.026, 0.02]], m, 2, 0, rows), skin);
    const w = joint(e, 0, -0.262, 0); put(w, new THREE.SphereGeometry(0.042, 12, 10), skin, 0.004, -0.035, 0, 0.55, 1.15, 0.95);
    if (fine) { for (let q = 0; q < 4; q++) put(w, new THREE.CapsuleGeometry(0.0095, 0.05, 3, 8), skin, 0.006, -0.1 + Math.abs(q - 1.4) * 0.006, (q - 1.5) * 0.02).rotation.x = (q - 1.5) * 0.09; put(w, new THREE.CapsuleGeometry(0.011, 0.035, 3, 8), skin, 0.034, -0.045, 0).rotation.z = 0.7; } else put(w, new THREE.SphereGeometry(0.03, 8, 6), skin, 0, -0.085, 0, 0.5, 1.2, 1);
    const l = joint(body, 0, HIP, s * 0.092);
    // Shorts end above the knee and stand away from the leg
    put(l, new THREE.SphereGeometry(0.088, m, 12), waist, 0, -0.01, 0, 1.12, 0.9, 0.92);
    put(l, loft([[0.05, 0.1, 0.072, 0, -s * 0.004], [-0.04, 0.114, 0.09], [-0.13, 0.112, 0.094, 0.002, s * 0.004], [-0.22, 0.116, 0.1, 0.004, s * 0.008], [-0.285, 0.122, 0.106, 0.004, s * 0.01]], m + 4, 2.25, 0.03, rows), shorts);
    put(l, loft([[-0.05, 0.086, 0.078, 0.004], [-0.16, 0.084, 0.076, 0.01], [-0.27, 0.074, 0.067, 0.01], [-0.36, 0.058, 0.055, 0.004], [-THIGH, 0.053, 0.051, 0.004]], m, 2, 0, rows), skin);
    const k = joint(l, 0, -THIGH, 0); put(k, new THREE.SphereGeometry(0.052, m, 10), skin, 0.006, 0, 0, 1.02, 1.1, 0.96);
    put(k, loft([[0, 0.05, 0.049, 0.002], [-0.06, 0.05, 0.05, -0.006], [-0.1, 0.053, 0.052, -0.012]], m, 2, 0, rows), skin);
    // Socks over the calf, folded at the top
    put(k, loft([[-0.072, 0.059, 0.057, -0.01], [-0.105, 0.061, 0.058, -0.013], [-0.17, 0.061, 0.056, -0.015], [-0.25, 0.05, 0.046, -0.009], [-0.34, 0.038, 0.036, -0.002], [-0.42, 0.042, 0.038, 0]], m, 2, 0.008, rows), sock);
    const f = joint(k, 0, -SHIN, 0), shoe = put(f, loft([[-0.058, 0.02, 0.022, 0, 0], [-0.05, 0.036, 0.034, 0, 0], [0, 0.044, 0.039, 0.004, 0], [0.06, 0.038, 0.043, -0.004, 0], [0.12, 0.028, 0.045, -0.013, 0], [0.165, 0.02, 0.037, -0.02, 0], [0.185, 0.006, 0.014, -0.024, 0]], m, 2.2, 0, rows), boot, 0, -0.024, 0);
    // Built standing up, then laid along the foot
    shoe.rotation.set(0, 0, -Math.PI / 2); shoe.scale.x = -1;
    put(f, new THREE.CapsuleGeometry(0.036, 0.155, 4, 10), sole, 0.062, -0.059, 0, 0.32, 1, 1.05).rotation.z = Math.PI / 2;
    if (fine) { put(f, new THREE.TorusGeometry(0.038, 0.009, 6, 16), boot, -0.002, 0.012, 0).rotation.x = Math.PI / 2; for (let q = 0; q < 4; q++) put(f, new THREE.CapsuleGeometry(0.0035, 0.034, 2, 6), std('#ffffff', 0.6), 0.055 + q * 0.018, 0.012 - q * 0.006, 0).rotation.x = Math.PI / 2; }
    shoulders.push(a); elbows.push(e); hands.push(w); hips.push(l); knees.push(k); ankles.push(f);
  }
  const touch: Figure['touch'] = [[body, 0, HIP - 0.11, 0], [chest, 0.13, 0.35, 0], [chest, -0.13, 0.35, 0], [head, 0.1, 0.1, 0], [head, -0.1, 0.14, 0], [head, 0, 0.25, 0]];
  for (const i of [0, 1]) touch.push([knees[i]!, 0.055, 0, 0], [ankles[i]!, 0.17, -0.07, 0], [ankles[i]!, -0.05, -0.07, 0], [hands[i]!, 0, -0.08, 0]);
  return { root, body, chest, head, shoulders, elbows, hands, hips, knees, ankles, joints: [body, chest, head, ...shoulders, ...elbows, ...hands, ...hips, ...knees, ...ankles], touch, press: false, last: null };
}
export function relax(f: Figure) { f.press = false; f.body.position.set(0, 0, 0); for (const j of f.joints) j.rotation.set(0, 0, 0); }

const spot = new THREE.Vector3();
/**
 * Finishes a pose: eases every joint towards it, as muscle would, then sets the lowest part of the body on the grass.
 * A positive body height is a jump and is kept.
 */
export function settle(f: Figure, t: number, quick = 20) {
  const dt = f.last ? t - f.last.t : -1, k = dt >= 0 && dt < 0.2 ? 1 - Math.exp(-dt * quick) : 1;
  const turns = f.joints.map((j, i) => (k < 1 ? f.last!.turns[i]!.slerp(j.quaternion, k) : j.quaternion.clone()));
  f.joints.forEach((j, i) => j.quaternion.copy(turns[i]!)); f.last = { t, turns };
  const air = Math.max(0, f.body.position.y); f.body.position.y = 0; f.root.updateMatrixWorld(true);
  let low = Infinity; for (const [o, x, y, z] of f.touch) if (f.press || !f.hands.includes(o)) low = Math.min(low, o.localToWorld(spot.set(x, y, z)).y);
  f.body.position.y = air - low + f.root.position.y; f.root.updateMatrixWorld(true);
}

export function sprint(f: Figure, t: number, effort: number, rate = 14) {
  const p = t * rate; f.body.position.y = Math.max(0, Math.abs(Math.sin(p)) - 0.45) * 0.12 * effort; f.body.rotation.z = -0.12 * effort; f.chest.rotation.set(0, Math.sin(p) * 0.22 * effort, -0.08 * effort); f.head.rotation.set(0, -Math.sin(p) * 0.18 * effort, 0.14 * effort);
  [1, -1].forEach((s, i) => { const w = Math.sin(p) * s; f.hips[i]!.rotation.z = (w * 0.85 + 0.18) * effort; f.knees[i]!.rotation.z = (-Math.max(0, Math.cos(p) * s) * 1.55 - 0.18) * effort; f.ankles[i]!.rotation.z = (-0.25 - w * 0.35) * effort; f.shoulders[i]!.rotation.set(side(i) * -0.12, 0, -w * 0.9 * effort); f.elbows[i]!.rotation.z = (1.45 - w * 0.25) * effort; });
}
/** Arm angles: forward and up, outward, then the forearm's bend and how far it crosses the chest. */
export const arm = (f: Figure, i: number, forward: number, out: number, bend: number, across: number, k: number) => {
  const s = f.shoulders[i]!, e = f.elbows[i]!;
  s.rotation.set(mix(s.rotation.x, -side(i) * out, k), 0, mix(s.rotation.z, forward, k)); e.rotation.set(0, mix(e.rotation.y, side(i) * across, k), mix(e.rotation.z, bend, k));
};
export const arms = (f: Figure, forward: number, out: number, bend: number, across: number, k: number) => { arm(f, 0, forward, out, bend, across, k); arm(f, 1, forward, out, bend, across, k); };
export const legs = (f: Figure, i: number, lift: number, bend: number, out = 0) => { f.hips[i]!.rotation.set(-side(i) * out, 0, lift); f.knees[i]!.rotation.z = -bend; f.ankles[i]!.rotation.z = Math.max(-0.7, Math.min(0.5, bend - lift)); };

/** Frees everything a scene holds on the graphics card. */
export function scrap(scene: THREE.Scene, gl: THREE.WebGLRenderer) {
  scene.traverse((o) => { if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments || o instanceof THREE.Sprite) { o.geometry.dispose(); for (const m of [o.material].flat()) { (m as THREE.MeshStandardMaterial).map?.dispose(); (m as THREE.Material).dispose(); } } }); gl.dispose(); gl.forceContextLoss();
}
