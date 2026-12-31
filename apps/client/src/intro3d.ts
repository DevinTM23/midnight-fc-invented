import * as THREE from 'three';
import { cells } from './glyphs.ts';
import { CREATOR, HELPER } from './name.ts';

/**
 * The opening scene in 3D: a camera down in the grass follows three players passing up the pitch, a cross is met
 * with a bicycle kick, and the scorer knee-slides into the camera.
 * Drawn at low resolution so it matches the pixel look. Distances are metres; the goal line is at x = GOAL_X.
 */
const GOAL_X = 39, PACE = 7.4;
// Scene seconds: overhead kick, ball in the net, cut to the celebration, knees down, through the letters, end.
const STRIKE = 2.15, NET = 2.72, CUT = 3.1, KNEES = 4.35, SMASH = 4.85, ARRIVE = 5.45, END = 5.75;
/** Slow motion, as [scene time it starts, scene time it ends, speed]: the kick, then the letters breaking. */
const SLOW = [[1.92, 2.24, 0.42], [SMASH - 0.04, END, 0.55]] as const;
/** Real seconds to scene seconds. */
function sceneTime(real: number): number {
  let scene = 0, left = real;
  for (const [from, to, speed] of SLOW) {
    if (left <= from - scene) return scene + left;
    left -= from - scene; scene = from;
    if (left <= (to - from) / speed) return scene + left * speed;
    left -= (to - from) / speed; scene = to;
  }
  return scene + left;
}
const LENGTH = END + SLOW.reduce((n, [from, to, speed]) => n + (to - from) * (1 / speed - 1), 0);

const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Repeatable scatter, so the scene looks the same every time. */
const scatter = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

const mat = (color: number) => new THREE.MeshLambertMaterial({ color });
export interface Runner { root: THREE.Group; arms: THREE.Object3D[]; legs: THREE.Object3D[]; knees: THREE.Object3D[]; phase: number }

/** A blocky player with swinging arms and bending knees. */
export function runner(shirt: number, shorts: number, skin: number, hair: number, phase: number): Runner {
  const root = new THREE.Group();
  const box = (parent: THREE.Object3D, w: number, h: number, d: number, color: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
    m.position.set(x, y, z); m.castShadow = true; parent.add(m);
    return m;
  };
  box(root, 0.28, 0.6, 0.46, shirt, 0, 1.2, 0);
  box(root, 0.3, 0.24, 0.44, shorts, 0, 0.84, 0);
  box(root, 0.24, 0.26, 0.24, skin, 0.02, 1.66, 0);
  box(root, 0.26, 0.1, 0.26, hair, 0, 1.82, 0); box(root, 0.08, 0.2, 0.26, hair, -0.1, 1.72, 0);
  // Eyes, brows and an open-mouthed shout
  for (const s of [-1, 1]) { box(root, 0.02, 0.05, 0.05, 0x15151c, 0.145, 1.69, s * 0.06); box(root, 0.02, 0.02, 0.07, hair, 0.146, 1.74, s * 0.06); }
  box(root, 0.02, 0.06, 0.1, 0x5a1a1a, 0.145, 1.58, 0); box(root, 0.02, 0.018, 0.09, 0xffffff, 0.15, 1.602, 0);
  const joint = (parent: THREE.Object3D, x: number, y: number, z: number) => { const j = new THREE.Object3D(); j.position.set(x, y, z); parent.add(j); return j; };
  const arms = [-1, 1].map((s) => { const a = joint(root, 0, 1.44, s * 0.3); box(a, 0.13, 0.24, 0.13, shirt, 0, -0.1, 0); box(a, 0.11, 0.34, 0.11, skin, 0.05, -0.36, 0); return a; });
  const knees: THREE.Object3D[] = [];
  const legs = [-1, 1].map((s) => {
    const l = joint(root, 0, 0.8, s * 0.12); box(l, 0.17, 0.36, 0.17, skin, 0, -0.2, 0);
    const k = joint(l, 0, -0.38, 0); box(k, 0.15, 0.32, 0.15, shirt, 0, -0.16, 0); box(k, 0.28, 0.1, 0.15, 0x15151c, 0.06, -0.36, 0);
    knees.push(k);
    return l;
  });
  return { root, arms, legs, knees, phase };
}
export function stride(r: Runner, t: number, effort = 1) {
  const p = t * 13 + r.phase;
  r.root.position.y = Math.abs(Math.sin(p)) * 0.09 * effort;
  r.root.rotation.z = -0.16 * effort;
  [1, -1].forEach((s, i) => {
    const swing = Math.sin(p) * s;
    r.legs[i]!.rotation.z = swing * 0.95 * effort;
    r.knees[i]!.rotation.z = -Math.max(0, Math.cos(p) * s) * 1.3 * effort - 0.15;
    r.arms[i]!.rotation.z = -swing * 1.05 * effort + 0.25;
  });
}

function crowdTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0a0f2b'; g.fillRect(0, 0, 256, 64);
  const colors = ['#ffd23f', '#1f2f86', '#e8e8f0', '#b3263a', '#3a4474', '#1b2350'];
  for (let y = 1, n = 0; y < 64; y += 5) for (let x = (y % 2) * 2; x < 256; x += 4, n++) {
    g.fillStyle = colors[Math.floor(scatter(n) * colors.length)]!; g.fillRect(x, y + 1, 3, 3);
    g.fillStyle = scatter(n + 9000) > 0.5 ? '#c98d5e' : '#6b452c'; g.fillRect(x + 1, y - 1, 1, 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** `length` is how long it lasts, in real seconds. */
export interface Scene3D { length: number; resize(): void; draw(t: number): void; dispose(): void }

/** Throws when the browser cannot do 3D; the caller then uses the flat version. */
export function createScene(canvas: HTMLCanvasElement): Scene3D {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.BasicShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0a1030);
  scene.fog = new THREE.Fog(0x0a1030, 30, 95);
  const camera = new THREE.PerspectiveCamera(58, 1, 0.05, 160);

  scene.add(new THREE.HemisphereLight(0xbcd0ff, 0x1c4a2a, 1.5));
  const sun = new THREE.DirectionalLight(0xfff2cc, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  scene.add(sun, sun.target);

  // Pitch, mown in stripes
  const shared = new THREE.PlaneGeometry(5, 90);
  for (let i = -3; i < 13; i++) {
    const strip = new THREE.Mesh(shared, mat(i % 2 ? 0x2f8f49 : 0x277c3e));
    strip.rotation.x = -Math.PI / 2; strip.position.set(i * 5 + 2.5, 0, 0); strip.receiveShadow = true; scene.add(strip);
  }
  const line = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color: 0xffffff }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); m.receiveShadow = true; scene.add(m);
  };
  line(GOAL_X, 0, 0.14, 80); line(GOAL_X - 16.5, 0, 0.12, 40); line(GOAL_X - 5.5, 0, 0.12, 18); line(4, 0, 0.12, 80);
  for (const s of [-1, 1]) { line(GOAL_X - 8.25, s * 20, 16.5, 0.12); line(GOAL_X - 2.75, s * 9, 5.5, 0.12); }

  // Real blades of grass near the camera's path
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.012, 0, 0, 0.012, 0, 0, 0.004, 1, 0], 3));
  blade.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const COUNT = 46000;
  const grass = new THREE.InstancedMesh(blade, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), COUNT);
  const place = new THREE.Object3D(), tint = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    place.position.set(mix(2, GOAL_X + 1, scatter(i)), 0, mix(-9, 10, scatter(i + 90000)));
    place.rotation.set((scatter(i + 1) - 0.5) * 0.7, scatter(i + 2) * Math.PI, (scatter(i + 3) - 0.5) * 0.7);
    place.scale.set(1, mix(0.04, 0.11, scatter(i + 4)), 1);
    place.updateMatrix(); grass.setMatrixAt(i, place.matrix);
    grass.setColorAt(i, tint.setHSL(mix(0.34, 0.39, scatter(i + 5)), 0.5, mix(0.24, 0.42, scatter(i + 6))));
  }
  scene.add(grass);

  // Stands and floodlights
  const crowd = crowdTexture();
  const seats: THREE.MeshBasicMaterial[] = [];
  const stand = (w: number, x: number, z: number, turn: number) => {
    const map = crowd.clone(); map.repeat.set(w / 26, 1);
    const look = new THREE.MeshBasicMaterial({ map, color: 0x9aa0c0 }); seats.push(look);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 15), look);
    const g = new THREE.Group(); m.position.y = 7.5; m.rotation.x = -0.5; g.add(m); g.position.set(x, 0.4, z); g.rotation.y = turn; scene.add(g);
  };
  stand(100, 20, -30, 0); stand(70, GOAL_X + 14, 0, -Math.PI / 2); stand(100, 20, 34, Math.PI);
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfff6c8, fog: false });
  for (const [x, z] of [[8, -40], [GOAL_X + 14, -34], [GOAL_X + 14, 34]] as const) {
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.5, 24, 0.5), mat(0x2b3566)); pole.position.set(x, 12, z); scene.add(pole);
    for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.1, 1.1), lamp); l.position.set(x, 24 + (i > 3 ? 1.5 : 0), z + ((i % 4) - 1.5) * 1.5); scene.add(l); }
  }

  // Goal, with a net that bulges
  const white = mat(0xffffff), HALF = 3.66, TOP = 2.44, DEEP = 2;
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), white); m.position.set(x, y, z); m.castShadow = true; scene.add(m); };
  bar(0.13, TOP, 0.13, GOAL_X, TOP / 2, -HALF); bar(0.13, TOP, 0.13, GOAL_X, TOP / 2, HALF); bar(0.13, 0.13, HALF * 2 + 0.13, GOAL_X, TOP, 0);
  const net = new THREE.PlaneGeometry(HALF * 2, TOP, 30, 11); net.rotateY(-Math.PI / 2);
  const rest = net.attributes.position!.clone();
  const mesh = new THREE.MeshBasicMaterial({ color: 0xdfe6ff, wireframe: true, transparent: true, opacity: 0.55 });
  const back = new THREE.Mesh(net, mesh); back.position.set(GOAL_X + DEEP, TOP / 2, 0); scene.add(back);
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(DEEP, TOP, 9, 11), mesh); m.position.set(GOAL_X + DEEP / 2, TOP / 2, s * HALF); scene.add(m); }
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(DEEP, HALF * 2, 9, 30), mesh); roof.rotation.x = -Math.PI / 2; roof.position.set(GOAL_X + DEEP / 2, TOP, 0); scene.add(roof);

  // Players: three attackers, two chasing defenders, a keeper
  const GOLD = 0xffd23f, NAVY = 0x1b2a6b, RED = 0xc8242e, PALE = 0xf0f0f4;
  const us = [runner(GOLD, NAVY, 0xc98d5e, 0x2a1a12, 0), runner(GOLD, NAVY, 0x6b452c, 0x15151c, 2), runner(GOLD, NAVY, 0xf1c29a, 0x6b3f1d, 4)];
  const them = [runner(RED, PALE, 0xf1c29a, 0x15151c, 1), runner(RED, PALE, 0x8a5a3a, 0x2a1a12, 3)];
  const keeper = runner(0x35d0e0, 0x22222c, 0xc98d5e, 0x15151c, 0);
  const wear = (parent: THREE.Object3D, w: number, h: number, d: number, color: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color)); m.position.set(x, y, z); m.castShadow = true; parent.add(m);
  };
  // Long sleeves, big gloves, a chest band and a collar
  keeper.arms.forEach((x) => { wear(x, 0.125, 0.3, 0.125, 0x35d0e0, 0.05, -0.34, 0); wear(x, 0.2, 0.2, 0.2, 0xff8a1f, 0.06, -0.58, 0); wear(x, 0.21, 0.05, 0.21, 0xffffff, 0.06, -0.48, 0); });
  wear(keeper.root, 0.3, 0.14, 0.48, 0x0f6f86, 0, 1.24, 0); wear(keeper.root, 0.3, 0.05, 0.3, 0xffffff, 0, 1.5, 0);
  keeper.legs.forEach((l) => { l.rotation.z = 0.35; }); keeper.knees.forEach((k) => { k.rotation.z = -0.6; });
  keeper.root.rotation.y = Math.PI;
  scene.add(...us.map((r) => r.root), ...them.map((r) => r.root), keeper.root);

  const ball = new THREE.Group();
  const skin = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }));
  skin.castShadow = true; ball.add(skin);
  for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), mat(0x15151c)); p.position.set(x * 0.112, y * 0.112, z * 0.112); ball.add(p);
  }
  scene.add(ball);

  // Where everyone is at time t
  const spots = [[4, -2.6], [7, 2.9], [11.2, -0.9]] as const;
  const at = (i: number, t: number) => new THREE.Vector3(spots[i]![0] + PACE * t, 0, spots[i]![1] + Math.sin(t * 1.3 + i * 2) * 0.35);
  const foot = (i: number, t: number) => at(i, t).add(new THREE.Vector3(0.62 + Math.sin(t * 13) * 0.12, 0.15, 0.1));
  const PASSES = [[0.45, 0.95, 0, 1]] as const;
  const CROSS = 1.35;
  /** Where boot meets ball. */
  const meet = at(2, STRIKE - 0.34).add(new THREE.Vector3(1.62, 2.0, -0.12));
  const target = new THREE.Vector3(GOAL_X + DEEP + 0.35, 1.5, -2.3);
  function ballAt(t: number): THREE.Vector3 {
    if (t >= NET) return target.clone().setY(Math.max(0.15, 1.5 - 5 * (t - NET) ** 2)).setX(target.x - Math.min(0.7, (t - NET) * 0.9));
    if (t >= STRIKE) { const u = (t - STRIKE) / (NET - STRIKE); return meet.clone().lerp(target, u).setY(mix(meet.y, 1.5, u) + Math.sin(u * Math.PI) * 0.25); }
    if (t >= CROSS) { const u = (t - CROSS) / (STRIKE - CROSS); return foot(1, CROSS).lerp(meet, u).setY(mix(0.15, meet.y, u) + Math.sin(u * Math.PI) * 1.15); }
    for (const [from, to, a, b] of PASSES) if (t >= from && t < to) { const u = (t - from) / (to - from); return foot(a, from).lerp(foot(b, to), u).setY(0.15 + Math.sin(u * Math.PI) * 0.25); }
    return foot(t < PASSES[0][0] ? 0 : 1, t);
  }

  const look = new THREE.Vector3(), eye = new THREE.Vector3();
  let last = ballAt(0);
  // Turf thrown up by the slide
  const turf = Array.from({ length: 36 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), mat(i % 3 ? 0x2f8f49 : 0x5a3d22)); m.visible = false; scene.add(m); return m; });
  /** The celebration's camera spot, looking back at the goal. */
  const CAM = new THREE.Vector3(20, 0.62, 3.2);

  // The credits: a wall of cubes between the camera and the scorer
  interface Cube { at: THREE.Vector3; size: number; v: THREE.Vector3; hit: number; spin: number; drop: number }
  let cubes: Cube[] = [];
  const MAX = 900, WALL = CAM.x + 4.4;
  const wall = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ emissive: 0x3a2a00 }), MAX);
  wall.castShadow = true; wall.frustumCulled = false; scene.add(wall);
  function buildWall(narrow: boolean) {
    const small = narrow ? 0.045 : 0.052, big = narrow ? 0.082 : 0.086;
    const lines: [string, number, number, number][] = narrow
      ? [['Created by', 2.85, small, 0xffffff], [CREATOR, 2.42, big, 0xffd23f], ['with help from', 1.7, 0.033, 0xffffff], [HELPER, 1.36, 0.058, 0xffd23f]]
      : [['Created by', 2.68, small, 0xffffff], [CREATOR, 2.2, 0.105, 0xffd23f], [`with help from ${HELPER}`, 1.34, small, 0xffffff]];
    cubes = []; let n = 0;
    for (const [text, top, size, color] of lines) for (const c of cells(text)) {
      if (n >= MAX) break;
      const z = CAM.z + (c.x + 0.5) * size, off = z - CAM.z, r = (k: number) => scatter(n * 7 + k);
      cubes.push({
        at: new THREE.Vector3(WALL, top - c.y * size, z), size: size * 0.94, hit: SMASH + Math.abs(off) * 0.075,
        v: new THREE.Vector3(-1.5 - r(1) * 6.5 / (1 + Math.abs(off)), 0.8 + r(2) * 4.6, off * 1.4 + (r(3) - 0.5) * 4), spin: (r(4) - 0.5) * 22, drop: r(5) * 0.22 + Math.abs(off) * 0.05,
      });
      wall.setColorAt(n++, tint.setHex(color));
    }
    wall.count = n;
    if (wall.instanceColor) wall.instanceColor.needsUpdate = true;
  }
  function moveWall(t: number) {
    wall.visible = t >= CUT;
    cubes.forEach((c, i) => {
      const fly = t - c.hit, land = smooth((t - CUT - c.drop) / 0.22);
      place.rotation.set(0, 0, 0); place.position.copy(c.at);
      if (fly > 0) {
        place.position.addScaledVector(c.v, fly); place.position.y = Math.max(c.size / 2, place.position.y - 5.5 * fly * fly);
        place.rotation.set(c.spin * fly, c.spin * 0.7 * fly, c.spin * 0.4 * fly);
      } else place.position.y += (1 - land) * 3;
      place.scale.setScalar(c.size * (fly > 0 ? 1 : Math.max(0.001, land)));
      place.updateMatrix(); wall.setMatrixAt(i, place.matrix);
    });
    wall.instanceMatrix.needsUpdate = true;
  }

  return {
    length: LENGTH,
    resize() {
      const w = innerWidth, h = innerHeight, scale = Math.max(1, Math.min(w, h) / 300);
      gl.setSize(Math.ceil(w / scale), Math.ceil(h / scale), false);
      camera.aspect = w / h; camera.fov = w < h ? 78 : 58; camera.updateProjectionMatrix();
      buildWall(w < h);
    },
    draw(real) {
      const t = sceneTime(real);
      const party = t >= CUT;
      // Lights down on the crowd so the credits stand out, and up again as they break.
      const dim = party ? mix(0.3, 0.8, smooth((t - SMASH) / 0.5)) : 1;
      for (const s of seats) s.color.setHex(0x9aa0c0).multiplyScalar(dim);
      for (const r of us) { r.root.rotation.set(0, 0, 0); r.arms.forEach((x) => x.rotation.set(0, 0, 0)); }
      us.forEach((r, i) => { r.root.position.copy(at(i, t)); stride(r, t); });
      const star = us[2]!;
      const kick = (t - STRIKE + 0.34) / 0.95; // 0 at take-off, about 0.36 at contact, 1 on the ground
      if (!party && kick > 0) {
        // Back to goal, fall backwards, scissor the legs overhead.
        const up = Math.min(1, kick), lean = smooth(up / 0.4);
        star.root.position.copy(at(2, STRIKE - 0.34)).x += Math.min(up, 1) * 1.6;
        star.root.position.y = up < 0.36 ? mix(0, 1.12, smooth(up / 0.36)) : mix(1.12, 0.3, smooth((up - 0.36) / 0.64));
        star.root.rotation.set(0, Math.PI, mix(0, 1.72, lean));
        const swing = smooth((up - 0.12) / 0.26);
        star.legs[1]!.rotation.z = mix(-0.5, 2.05, swing) - smooth((up - 0.5) / 0.5) * 0.9; star.knees[1]!.rotation.z = mix(-1.3, -0.05, swing);
        star.legs[0]!.rotation.z = mix(1.5, 0.35, swing); star.knees[0]!.rotation.z = -0.7;
        star.arms[0]!.rotation.set(1.3, 0, -0.5); star.arms[1]!.rotation.set(-1.3, 0, -0.5);
      }
      if (party) {
        // Runs at the camera, drops, and slides in on both knees with arms wide.
        const far = CAM.x + 16, near = CAM.x + 1.15, down = smooth((t - KNEES + 0.12) / 0.24);
        const run = Math.min(1, (t - CUT) / (ARRIVE - CUT));
        // Paced so the knees reach the letters exactly at SMASH.
        const s = (SMASH - CUT) / (ARRIVE - CUT), reach = (far - WALL - 0.35) / (far - near), curve = Math.log(1 - reach) / Math.log(1 - s);
        star.root.position.set(mix(far, near, 1 - (1 - run) ** curve), 0, CAM.z - 0.05);
        stride(star, t, 1 - down);
        star.root.rotation.set(0, Math.PI, mix(-0.16, 0.2, down));
        star.root.position.y = mix(star.root.position.y, -0.36, down);
        star.legs.forEach((l, i) => { l.rotation.z = mix(l.rotation.z, 0.3, down); l.rotation.x = (i ? -1 : 1) * 0.22 * down; });
        star.knees.forEach((k) => { k.rotation.z = mix(k.rotation.z, -1.85, down); });
        star.arms.forEach((x, i) => { x.rotation.set((i ? -1 : 1) * 2.15 * down, 0, mix(x.rotation.z, 0.1, down)); });
        // Teammates chase after them.
        [0, 1].forEach((i) => {
          const r = us[i]!; r.root.position.set(star.root.position.x + 3.4 + i * 1.5, r.root.position.y, CAM.z + (i ? 1.9 : -2)); r.root.rotation.y = Math.PI;
          r.arms.forEach((x, k) => { x.rotation.x = (k ? -1 : 1) * 2.6; });
        });
      }
      turf.forEach((m, i) => {
        const age = ((t - KNEES) * 2.4 + scatter(i)) % 1;
        m.visible = t > KNEES && t < ARRIVE;
        m.position.set(star.root.position.x + 0.2 + age * 1.6 * scatter(i + 50), 0.05 + Math.sin(age * Math.PI) * 0.7 * scatter(i + 90), star.root.position.z + (scatter(i + 7) - 0.5) * (0.5 + age * 1.6));
      });
      them.forEach((r, i) => { r.root.position.set((i ? 9.4 : 1.6) + (PACE - 0.5) * Math.min(t, 2.6), 0, i ? -3.4 : 0.4); stride(r, t + 0.3, t > 2.6 ? 0.1 : 1); r.root.visible = !party; });
      const dive = smooth((t - STRIKE - 0.2) / 0.5);
      keeper.root.position.set(GOAL_X - 0.7, dive * 0.75, mix(0.6, -1.35, dive)); keeper.root.rotation.x = dive * 1.25;
      keeper.arms.forEach((a, i) => { a.rotation.x = (i ? -1 : 1) * mix(0.5, 2.7, dive); });

      const b = ballAt(t), step = b.distanceTo(last);
      ball.position.copy(b); ball.rotation.z -= Math.min(1, step * 3); last = b;

      const pos = net.attributes.position!, hit = t - NET;
      const bulge = hit < 0 ? 0 : 0.75 * Math.exp(-hit * 2.2) * Math.cos(hit * 9) ;
      for (let i = 0; i < pos.count; i++) {
        const y = rest.getY(i), z = rest.getZ(i), d = (y - 0.28) ** 2 + (z + 2.3) ** 2;
        pos.setX(i, rest.getX(i) + bulge * Math.exp(-d * 0.7));
      }
      pos.needsUpdate = true;

      // Camera: skims the grass beside them, circles behind the kick, watches it go in, then waits for the slide.
      const mid = at(1, t), behind = smooth((t - 1.25) / 0.8), chase = smooth((t - STRIKE - 0.08) / 0.55);
      const kx = at(2, STRIKE).x;
      eye.set(mix(mid.x + 2.6 + t * 0.4, kx - 2.9, behind), mix(0.26, 0.55, behind), mix(6.6, 2.6, behind));
      eye.lerp(new THREE.Vector3(kx + 3.2, 1.1, 1.7), chase);
      look.copy(b).lerp(new THREE.Vector3(mid.x + 1.6, 0.95, 0), 0.62 * (1 - behind));
      look.lerp(new THREE.Vector3(kx + 0.9, 1.45, -0.7), behind * (1 - chase) * 0.75);
      look.lerp(new THREE.Vector3(GOAL_X + 1, 1.35, -0.4), chase * 0.75);
      look.y = Math.max(look.y, 0.85);
      if (party) {
        const bump = Math.max(0, 1 - Math.abs(t - SMASH - 0.05) / 0.3) * 0.06;
        eye.copy(CAM); eye.y += Math.sin(t * 90) * bump;
        look.set(CAM.x + 6, 1.22, CAM.z);
      }
      moveWall(t);
      camera.position.copy(eye); camera.lookAt(look);
      sun.position.set(eye.x - 8, 20, 14); sun.target.position.set(eye.x + 2, 0, 0);
      gl.render(scene, camera);
    },
    dispose() {
      scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); for (const m of [o.material].flat()) { (m as THREE.MeshBasicMaterial).map?.dispose(); m.dispose(); } } });
      gl.dispose(); gl.forceContextLoss();
    },
  };
}
