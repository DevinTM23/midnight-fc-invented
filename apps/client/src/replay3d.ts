import { GOAL, PITCH } from '@pixel-pitch/sim';
import * as THREE from 'three';
import { arms, figure, legs, mix, relax, scrap, settle, smooth, sprint, type Dress } from './athlete.ts';
import type { Reel } from './reel.ts';
import { cuts, lengthOf, RATE, type Moment } from './tape.ts';

const rnd = (i: number) => { const s = Math.sin(i * 57.3 + 4.7) * 43758.5453; return s - Math.floor(s); };
const HIGH = 2.7, DEEP = 2.2, MID = PITCH.width / 2, END = PITCH.length;

/** Plays a recorded attack again in 3D. `cast` is everyone on the pitch, in the same order as the recording. */
export function replay(canvas: HTMLCanvasElement, moments: readonly Moment[], goal: boolean, cast: readonly Dress[], roles: readonly string[], colors: readonly [string, string]): Reel & { seconds: number; /** When each new angle begins. */ marks: number[] } {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.15;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a1030); scene.fog = new THREE.Fog(0x0a1030, 45, 130);
  const cam = new THREE.PerspectiveCamera(42, 1, 0.1, 220), lam = (color: THREE.ColorRepresentation, more: object = {}) => new THREE.MeshLambertMaterial({ color, ...more });
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a6a48, 1.9)); const sun = new THREE.DirectionalLight(0xfff6e0, 2.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.normalBias = 0.03; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 }); scene.add(sun, sun.target);
  const flat = (w: number, d: number, m: THREE.Material, x: number, y: number, z: number) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); o.rotation.x = -Math.PI / 2; o.position.set(x, y, z); o.receiveShadow = true; scene.add(o); return m; };
  const stripes: THREE.MeshLambertMaterial[] = []; flat(180, 140, lam(0x184a29), 60, -0.02, MID); for (let i = 0; i < 15; i++) stripes.push(flat(7, PITCH.width, lam(i % 2 ? 0x2a7440 : 0x216334), 3.5 + i * 7, 0, MID) as THREE.MeshLambertMaterial);
  const chalk = new THREE.MeshBasicMaterial({ color: 0xe8f4ea }), line = (w: number, d: number, x: number, z: number) => flat(w, d, chalk, x, 0.012, z);
  line(END, 0.12, END / 2, 0); line(END, 0.12, END / 2, PITCH.width); line(0.12, PITCH.width, END, MID); line(0.12, PITCH.width, END / 2, MID);
  line(0.12, 40.3, END - 16.5, MID); line(0.12, 20, END - 5.5, MID); for (const s of [-1, 1]) { line(16.5, 0.12, END - 8.25, MID + s * 20.15); line(5.5, 0.12, END - 2.75, MID + s * 10); } line(0.24, 0.24, END - 11, MID);

  // The goal and its net
  const post = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }), bar = (len: number, x: number, y: number, z: number, axis: 'x' | 'y' | 'z', r = 0.06) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 12), post); if (axis === 'x') o.rotation.z = Math.PI / 2; if (axis === 'z') o.rotation.x = Math.PI / 2; o.position.set(x, y, z); o.castShadow = true; scene.add(o); };
  const wide = GOAL.bottom - GOAL.top; bar(HIGH, END, HIGH / 2, GOAL.top, 'y'); bar(HIGH, END, HIGH / 2, GOAL.bottom, 'y'); bar(wide + 0.12, END, HIGH, MID, 'z'); for (const z of [GOAL.top, GOAL.bottom]) { bar(HIGH, END + DEEP, HIGH / 2, z, 'y', 0.03); bar(DEEP, END + DEEP / 2, HIGH, z, 'x', 0.03); }
  const strands: number[] = [], across = 44, up = 11, deep = 9, seg = (a: number[], b: number[]) => strands.push(...a, ...b);
  for (let i = 0; i <= across; i++) { const z = mix(GOAL.top, GOAL.bottom, i / across); for (let j = 0; j < up; j++) seg([END + DEEP, (j / up) * HIGH, z], [END + DEEP, ((j + 1) / up) * HIGH, z]); seg([END, HIGH, z], [END + DEEP, HIGH, z]); }
  for (let j = 0; j <= up; j++) { const y = (j / up) * HIGH; for (let i = 0; i < across; i++) seg([END + DEEP, y, mix(GOAL.top, GOAL.bottom, i / across)], [END + DEEP, y, mix(GOAL.top, GOAL.bottom, (i + 1) / across)]); for (const z of [GOAL.top, GOAL.bottom]) seg([END, y, z], [END + DEEP, y, z]); }
  for (let q = 1; q < deep; q++) { const x = END + (q / deep) * DEEP; seg([x, HIGH, GOAL.top], [x, HIGH, GOAL.bottom]); for (const z of [GOAL.top, GOAL.bottom]) seg([x, 0, z], [x, HIGH, z]); }
  const rest = new Float32Array(strands), net = new THREE.BufferGeometry(); net.setAttribute('position', new THREE.Float32BufferAttribute(strands, 3)); scene.add(new THREE.LineSegments(net, new THREE.LineBasicMaterial({ color: 0xe8eef6, transparent: true, opacity: 0.5 })));

  // Crowds behind the goal and along both sides
  const FANS = 4200, at = new THREE.Object3D(), tint = new THREE.Color(), crowd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.46, 0.8, 0.46), lam(0xffffff), FANS), heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 6, 5), lam(0xffffff), FANS);
  for (let i = 0; i < FANS; i++) { const bank = i % 3, k = Math.floor(i / 3), row = Math.floor(k / 100), along = (k % 100) * 0.75 + (row % 2) * 0.37, back = 8 + row * 0.95, y = 0.9 + row * 0.62; if (bank === 0) at.position.set(END + back, y, MID - 37 + along); else at.position.set(END - 70 + along, y, bank === 1 ? -back + 3 : PITCH.width + back - 3); at.updateMatrix(); crowd.setMatrixAt(i, at.matrix); at.position.y += 0.55; at.updateMatrix(); heads.setMatrixAt(i, at.matrix); const r = rnd(i), dark = new THREE.Color(0x141c44); crowd.setColorAt(i, tint.set(r < 0.5 ? colors[0] : r < 0.75 ? colors[1] : r < 0.9 ? '#e8e8f0' : '#8a5a3a').multiplyScalar(0.4).lerp(dark, 0.3)); heads.setColorAt(i, tint.set(['#e0b48c', '#8a5a3a', '#c89068', '#5c3a26'][i % 4]!).multiplyScalar(0.45).lerp(dark, 0.25)); }
  scene.add(crowd, heads); for (let i = 0; i < 11; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.9, 6.4), lam(colors[i % 2]!)); b.position.set(END + 5.2, 0.45, MID - 33 + i * 6.6); scene.add(b); }

  const people = cast.map((d) => figure(d, false)); scene.add(...people.map((p) => p.root));
  const skin = document.createElement('canvas'); skin.width = 128; skin.height = 64; { const g = skin.getContext('2d')!; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 64); g.fillStyle = '#1a1a22'; for (let i = 0; i < 12; i++) { g.beginPath(); g.arc((i % 4) * 32 + (Math.floor(i / 4) % 2) * 16 + 8, 10 + Math.floor(i / 4) * 22, 6, 0, 7); g.fill(); } }
  const map = new THREE.CanvasTexture(skin); map.colorSpace = THREE.SRGBColorSpace; const ball = new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), new THREE.MeshStandardMaterial({ map, roughness: 0.4 })); ball.castShadow = true; scene.add(ball);

  // Mown grass with some grain, floodlights with a glow, and camera flashes in the stands
  const turf = document.createElement('canvas'); turf.width = turf.height = 256; { const g = turf.getContext('2d')!; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 9000; i++) { g.fillStyle = rnd(i) < 0.5 ? 'rgba(0,30,0,.13)' : 'rgba(255,255,190,.12)'; g.fillRect(rnd(i + 1) * 256, rnd(i + 2) * 256, 1, 2 + rnd(i + 3) * 4); } }
  const grain = new THREE.CanvasTexture(turf); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.repeat.set(3, 26); grain.anisotropy = 8; for (const o of stripes) { o.map = grain; o.needsUpdate = true; }
  const halo = document.createElement('canvas'); halo.width = halo.height = 64; { const g = halo.getContext('2d')!, f = g.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, 'rgba(255,255,240,1)'); f.addColorStop(0.25, 'rgba(255,248,215,.55)'); f.addColorStop(1, 'rgba(255,240,200,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64); }
  const shine = new THREE.CanvasTexture(halo), glow = (x: number, y: number, z: number, size: number) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map: shine, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); o.position.set(x, y, z); o.scale.setScalar(size); scene.add(o); return o; };
  for (const [x, z] of [[END + 24, -14], [END + 24, PITCH.width + 14], [END - 50, -26], [END - 50, PITCH.width + 26]] as const) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.6, 27, 8), lam(0x8a92a4, { fog: false })); m.position.set(x, 13.5, z); scene.add(m); for (let q = 0; q < 6; q++) glow(x, 26 + (q % 2) * 1.8, z + (Math.floor(q / 2) - 1) * 2, 4.5); glow(x, 27, z, 17); }
  const flashes = Array.from({ length: 16 }, () => glow(0, -50, 0, 1.6));
  /** The ball leaves a streak of light when it is struck hard. */
  const TRAIL = 60, trail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe2a0, transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false }), TRAIL); trail.frustumCulled = false; scene.add(trail);

  // ---- Working out the action ----
  const n = moments.length, final = moments[n - 1]!, list = cuts(moments, goal), seconds = lengthOf(list), marks = list.map((_, i) => lengthOf(list.slice(0, i))), count = people.length;
  /** Ground covered so far, so that feet keep pace with the grass. */
  const strides = people.map((_, p) => { const out = [0]; for (let i = 1; i < n; i++) out.push(out[i - 1]! + Math.hypot(moments[i]!.x[p]! - moments[i - 1]!.x[p]!, moments[i]!.y[p]! - moments[i - 1]!.y[p]!)); return out; });
  const kicks = moments.flatMap((m, i) => (i && m.owner < 0 && m.kicker >= 0 && (moments[i - 1]!.owner >= 0 || moments[i - 1]!.kicker !== m.kicker) ? [{ i, id: m.kicker }] : []));
  // Where the ball goes after the whistle: into the net and down, or onwards a little.
  const old = moments[Math.max(0, n - 5)]!, span = Math.min(4, n - 1) || 1, fly = [0, 1, 2].map((q) => (final.ball[q]! - old.ball[q]!) / span) as [number, number, number], tail: [number, number, number][] = [];
  { let [x, y, z] = final.ball, [vx, vy, vz] = fly; if (goal) { vx = Math.max(vx, 0.22); z = Math.min(z, HIGH - 0.4); } for (let i = 0; i < 80; i++) { x += vx; y += vy; z += vz; vz -= 9.8 / RATE / RATE; if (z < 0) { z = 0; vz = Math.abs(vz) * 0.45; vx *= 0.8; vy *= 0.8; } if (goal) { if (x > END + DEEP - 0.2) { x = END + DEEP - 0.2; vx = 0; vy *= 0.2; } y = Math.min(GOAL.bottom - 0.2, Math.max(GOAL.top + 0.2, y)); z = Math.min(z, HIGH - 0.2); } tail.push([x, y, z]); } }
  const ballAt = (i: number): [number, number, number] => { const a = Math.floor(i), f = i - a, get = (q: number) => (q < n ? moments[q]!.ball : tail[Math.min(tail.length - 1, q - n)]!), p = get(a), r = get(a + 1); return [mix(p[0], r[0], f), mix(p[1], r[1], f), mix(p[2], r[2], f)]; };
  const spotOf = (p: number, i: number): [number, number] => { const a = Math.min(n - 1, Math.floor(i)), b = Math.min(n - 1, a + 1), f = Math.min(1, i - a), m = moments[a]!, r = moments[b]!; const over = Math.max(0, i - (n - 1)), q = moments[Math.max(0, n - 7)]!, glide = 14 * (1 - Math.exp(-over / 14)) / Math.min(6, n - 1); return [mix(m.x[p]!, r.x[p]!, f) + (over ? (final.x[p]! - q.x[p]!) * glide : 0), mix(m.y[p]!, r.y[p]!, f) + (over ? (final.y[p]! - q.y[p]!) * glide : 0)]; };
  const yaw = new Array<number>(count).fill(0), hit = tail.findIndex((q) => q[0] >= END + DEEP - 0.25);
  let shown = -1, last = 0; const eye = new THREE.Vector3(), look = new THREE.Vector3(), rolled = new THREE.Vector3();
  return {
    seconds, marks,
    resize() { const w = innerWidth, h = innerHeight, k = Math.max(1, Math.min(w, h) / 900); gl.setSize(Math.ceil(w / k), Math.ceil(h / k), false); cam.aspect = w / h; cam.fov = w < h ? 62 : 42; cam.updateProjectionMatrix(); },
    draw(t: number) {
      const c = Math.max(0, marks.filter((q) => t >= q).length - 1), cut = list[c]!, i = Math.min(cut.to, cut.from + (t - marks[c]!) * RATE * cut.speed), fresh = c !== shown, clock = i / RATE, b = ballAt(i), now = moments[Math.min(n - 1, Math.floor(i))]!, over = i - (n - 1);
      if (fresh) { shown = c; for (const p of people) p.last = null; }
      people.forEach((f, p) => {
        const [x, z] = spotOf(p, i), [x0, z0] = spotOf(p, Math.max(0, i - 4)), [x1, z1] = spotOf(p, i + 4), vx = (x1 - x0) * RATE / 8, vz = (z1 - z0) * RATE / 8, v = Math.hypot(vx, vz), keeper = roles[p] === 'keeper';
        const want = !keeper && v > 0.9 ? Math.atan2(-vz, vx) : Math.atan2(-(b[1] - z), b[0] - x), turn = Math.atan2(Math.sin(want - yaw[p]!), Math.cos(want - yaw[p]!)); yaw[p] = fresh ? want : yaw[p]! + turn * Math.min(1, Math.abs(t - last) * 9);
        relax(f); f.root.position.set(x, 0, z); f.root.rotation.y = yaw[p]!;
        const far = Math.min(n - 1, i), a = Math.floor(far), gone = mix(strides[p]![a]!, strides[p]![Math.min(n - 1, a + 1)]!, far - a) + Math.max(0, over) * v / RATE;
        if (v > 0.35) sprint(f, gone, Math.min(1, 0.25 + v / 7), 2.15); else { arms(f, 0.2, 0.22, 0.6, 0, 1); [0, 1].forEach((q) => legs(f, q, 0.14, 0.3, 0.1)); f.chest.rotation.z = -0.12; }
        const k = kicks.find((q) => q.id === p && i > q.i - 13 && i < q.i + 20);
        if (k && now.bike !== p) { const u = i - k.i, swing = u < -4 ? mix(0, -0.95, smooth((u + 13) / 9)) : u < 3 ? mix(-0.95, 0.8, smooth((u + 4) / 7)) : mix(0.8, 0.1, smooth((u - 3) / 16)); legs(f, 0, swing, swing < 0 ? 1.45 : 0.2); legs(f, 1, 0.08, 0.3); f.body.rotation.z = 0.05; f.chest.rotation.set(0, -swing * 0.35, -0.06); arms(f, 0.1, 0.75, 0.45, 0, 0.8); f.body.position.y = 0; }
        if (now.bike === p || (k && moments[Math.max(0, k.i - 2)]!.bike === p)) { f.body.rotation.z = 1.75; f.body.position.y = 0.85; legs(f, 0, 1.6, 0.15); legs(f, 1, 0.5, 1.2); arms(f, -0.6, 1.0, 0.3, 0, 1); }
        if (keeper) {
          const reach = ballAt(n - 1)[1] - final.y[p]!, d = now.shot || over > 0 ? smooth((i - (n - 20)) / 15) * Math.min(1, Math.max(0, Math.abs(reach) - 0.25) / 1.2) : 0; arms(f, 0.75, 0.55, 0.9, 0, 1); [0, 1].forEach((q) => legs(f, q, 0.35, 0.65, 0.18));
          if (d > 0) { f.root.rotation.y = Math.PI; f.root.position.z += Math.sign(reach) * d * 0.9; f.body.rotation.x = -Math.sign(reach) * 1.3 * d; f.body.position.y = Math.sin(Math.min(1, Math.max(0, (i - (n - 20)) / 34)) * Math.PI) * 0.75 * d; arms(f, 2.7, 0.18, 0.08, 0, d); legs(f, 0, 0.1, 0.25); legs(f, 1, 0.45 * d, 0.8 * d); }
        } else if (goal && over > 10) { const u = smooth((over - 10 - p) / 12); if (roles[p] === 'attacker') { arms(f, 0.5, 2.35, 0.2, 0, u); f.head.rotation.z = 0.25 * u; } else { f.chest.rotation.z = -0.35 * u; f.head.rotation.z = -0.35 * u; arms(f, 0.35, 0.3, 1.5, 0.5, u); } }
        settle(f, clock / cut.speed);
      });
      rolled.set(b[0] - ball.position.x, 0, b[1] - ball.position.z); const far = rolled.length(); if (far > 0.001 && far < 3) ball.rotateOnWorldAxis(rolled.set(rolled.z, 0, -rolled.x).normalize(), far / 0.15);
      ball.position.set(b[0], b[2] + 0.15, b[1]);
      const fast = kicks.length && i > kicks.at(-1)!.i; for (let q = 0; q < TRAIL; q++) { const back = i - 0.3 - q * 0.22, on = fast && back > kicks.at(-1)!.i && back < n + 6; if (on) { const [bx, bz, by] = ballAt(back); at.position.set(bx, by + 0.15, bz); } else at.position.set(0, -20, 0); at.rotation.set(0, 0, 0); at.scale.setScalar(on ? 1 - q / TRAIL : 0.001); at.updateMatrix(); trail.setMatrixAt(q, at.matrix); } trail.instanceMatrix.needsUpdate = true; at.scale.setScalar(1);
      const blink = Math.floor(t * 11); flashes.forEach((o, q) => { const k = rnd(q * 7 + blink * 13), bank = q % 3, row = Math.floor(rnd(q + blink) * 13), along = rnd(q * 3 + blink * 5) * 74; o.visible = k > 0.62; o.position.set(bank ? END - 70 + along : END + 8 + row * 0.95, 1.5 + row * 0.62, bank ? (bank === 1 ? -5 - row * 0.95 : PITCH.width + 5 + row * 0.95) : MID - 37 + along); });
      // The net bulges where the ball lands
      const push = goal && hit >= 0 && i > n + hit - 1 ? (i - n - hit + 1) / RATE : -1, pos = net.getAttribute('position') as THREE.BufferAttribute;
      if (push >= 0) { const wave = 0.75 * Math.exp(-push * 3.2) * Math.abs(Math.cos(push * 9)), [, ty, tz] = tail[hit]!; for (let q = 0; q < pos.count; q++) { const x = rest[q * 3]!, y = rest[q * 3 + 1]!, z = rest[q * 3 + 2]!; pos.setX(q, x > END + DEEP - 0.01 ? x + wave * Math.exp(-((z - ty) ** 2 + (y - tz) ** 2) / 1.6) : x); } pos.needsUpdate = true; } else if (fresh) { (pos.array as Float32Array).set(rest); pos.needsUpdate = true; }
      const near = final.ball[1] < MID ? -1 : 1;
      if (cut.view === 'side') { eye.set(Math.min(b[0] - 9, END - 13), 3.6, MID + (b[1] - MID) * 0.8 + near * 13); look.set(mix(b[0], END, 0.1), 0.9, mix(b[1], MID, 0.12)); }
      else if (cut.view === 'hero') { // low and close, drifting round whoever strikes it
        const id = kicks.at(-1)?.id ?? 0, [hx, hz] = spotOf(id, i), u = (t - marks[c]!) / Math.max(0.1, (cut.to - cut.from) / RATE / cut.speed), a = near * mix(0.95, 0.45, smooth(u)); eye.set(hx + Math.cos(a) * 4.3, mix(0.55, 0.95, u), hz + Math.sin(a) * 4.3); look.set(hx + 0.35, 0.95, hz); }
      else { const u = smooth((t - marks[c]!) / 2.4); eye.set(END + mix(4.9, 3.9, u), mix(2.1, 2.7, u), MID - near * mix(4.6, 2.6, u)); look.set(b[0], Math.max(0.9, b[2] * 0.7), b[1]); }
      const ease = fresh ? 1 : Math.min(1, Math.abs(t - last) * 4.5); if (fresh) { cam.position.copy(eye); scene.userData.look = look.clone(); } else { cam.position.lerp(eye, ease); (scene.userData.look as THREE.Vector3).lerp(look, Math.min(1, ease * 1.8)); }
      cam.lookAt(scene.userData.look as THREE.Vector3); last = t;
      sun.position.set(b[0] - 14, 30, b[1] - 16); sun.target.position.set(b[0], 0, b[1]);
      gl.render(scene, cam);
    },
    dispose() { scrap(scene, gl); },
  };
}
