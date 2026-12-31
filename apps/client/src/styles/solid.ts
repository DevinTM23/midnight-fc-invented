import * as THREE from 'three';
import { GOAL } from '@pixel-pitch/sim';
import { runner, stride, type Runner } from '../intro3d.ts';
import { HAIR, SKIN } from '../sprites.ts';
import { camera, type Frame } from './flat.ts';

const hex = (c: string) => parseInt(c.slice(1), 16);
const lambert = (color: number) => new THREE.MeshLambertMaterial({ color });

/** B and F share a pitch and camera; `toy` swaps the runners for table-football figures on bases. */
export function solid(canvas: HTMLCanvasElement, looks: Frame['looks'], toy: boolean) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: toy });
  gl.shadowMap.enabled = true; gl.shadowMap.type = toy ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(toy ? 0x3a2416 : 0x0a1030); if (!toy) scene.fog = new THREE.Fog(0x0a1030, 45, 110);
  const cam = new THREE.PerspectiveCamera(toy ? 30 : 42, 16 / 9, 0.1, 250);
  scene.add(new THREE.HemisphereLight(toy ? 0xfff1dc : 0xbcd0ff, toy ? 0x5a3a20 : 0x1c4a2a, toy ? 1.9 : 1.6));
  const sun = new THREE.DirectionalLight(0xfff2cc, 2.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 40, bottom: -40, near: 1, far: 140 }); scene.add(sun, sun.target);
  const flat = (w: number, d: number, x: number, z: number, y: number, color: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lambert(color)); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m; };
  flat(300, 300, 52, 34, -0.1, toy ? 0x3a2416 : 0x1b5e30);
  for (let i = 0; i < 21; i++) flat(5, 68, i * 5 + 2.5, 34, 0, toy ? (i % 2 ? 0x2c8a4b : 0x2a8447) : i % 2 ? 0x2f8f49 : 0x277c3e);
  const line = (x: number, z: number, w: number, d: number) => flat(w, d, x, z, 0.03, 0xffffff);
  line(52.5, 0, 105, 0.25); line(52.5, 68, 105, 0.25); line(105, 34, 0.25, 68); line(52.5, 34, 0.25, 68); line(88.5, 34, 0.25, 40.3); line(96.7, 13.84, 16.5, 0.25); line(96.7, 54.16, 16.5, 0.25); line(99.5, 34, 0.25, 18.3);
  const ring = new THREE.Mesh(new THREE.RingGeometry(9, 9.25, 48), lambert(0xffffff)); ring.rotation.x = -Math.PI / 2; ring.position.set(52.5, 0.03, 34); scene.add(ring);
  const post = (w: number, h: number, d: number, x: number, y: number, z: number, color = 0xffffff) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lambert(color)); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; scene.add(m); };
  const mid = (GOAL.top + GOAL.bottom) / 2, wide = GOAL.bottom - GOAL.top;
  post(0.25, 3, 0.25, 105, 1.5, GOAL.top); post(0.25, 3, 0.25, 105, 1.5, GOAL.bottom); post(0.25, 0.25, wide, 105, 3, mid);
  const net = new THREE.MeshBasicMaterial({ color: 0xe6ecff, wireframe: true, transparent: true, opacity: 0.5 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(wide, 3, 22, 7), net); back.rotation.y = -Math.PI / 2; back.position.set(107.4, 1.5, mid); scene.add(back);
  if (toy) for (const [w, d, x, z] of [[125, 4, 52, -5], [125, 4, 52, 73], [4, 82, 112, 34]] as const) post(w, 4, d, x, 1.4, z, 0x8a5a32);
  else for (const [x, z, turn, w] of [[52, -16, 0, 130], [124, 34, -Math.PI / 2, 80]] as const) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 18, 60, 9), new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); const n = m.geometry.attributes.position!.count, col = new Float32Array(n * 3), c = new THREE.Color(); for (let i = 0; i < n; i++) { c.set(['#ffd23f', '#1f2f86', '#c8242e', '#e8e8f0', '#1b2350'][(i * 7 + (i % 11)) % 5]!).multiplyScalar(0.45); col.set([c.r, c.g, c.b], i * 3); } m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3)); m.rotation.order = 'YXZ'; m.rotation.set(-0.5, turn, 0); m.position.set(x, 8, z); scene.add(m); }

  const kits = (i: number): [number, number] => (i === 12 ? [0x19c3b2, 0x0b3b46] : i < 6 ? [0xffc928, 0x1d2d7a] : [0xe5383b, 0xffffff]);
  const men: Runner[] = [], toys: THREE.Group[] = [];
  looks.forEach((l, i) => {
    const [shirt, shorts] = kits(i), skin = hex(SKIN[l.skin - 1]!), hair = hex(HAIR[l.hair]!);
    if (!toy) { const r = runner(shirt, shorts, skin, hair, i); r.root.scale.setScalar(1.65); scene.add(r.root); men.push(r); return; }
    const g = new THREE.Group(), gloss = (color: number) => new THREE.MeshPhongMaterial({ color, shininess: 90, specular: 0x666666 });
    const add = (geo: THREE.BufferGeometry, color: number, x: number, y: number, z = 0) => { const m = new THREE.Mesh(geo, gloss(color)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    add(new THREE.CylinderGeometry(1.15, 1.35, 0.45, 24), shirt, 0, 0.22); add(new THREE.CylinderGeometry(1, 1.15, 0.12, 24), 0xffffff, 0, 0.5);
    add(new THREE.CapsuleGeometry(0.2, 0.6, 4, 10), skin, 0.3, 1.05, 0.22).rotation.z = 0.5; add(new THREE.CapsuleGeometry(0.2, 0.6, 4, 10), skin, -0.1, 1.05, -0.22).rotation.z = -0.25;
    add(new THREE.CylinderGeometry(0.42, 0.5, 0.5, 16), shorts, 0, 1.6); add(new THREE.CapsuleGeometry(0.45, 0.6, 4, 14), shirt, 0.05, 2.2);
    for (const s of [-1, 1]) add(new THREE.CapsuleGeometry(0.15, 0.7, 4, 8), i === 12 ? 0xff8a1f : shirt, 0.05, 2.25, s * 0.6).rotation.x = s * 0.5;
    add(new THREE.SphereGeometry(0.42, 18, 14), skin, 0.08, 3.15); const cap = add(new THREE.SphereGeometry(0.44, 18, 10, 0, 7, 0, 1.5), hair, 0.03, 3.2); cap.rotation.z = 0.3;
    scene.add(g); toys.push(g);
  });
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(toy ? 0.55 : 0.32, toy ? 3 : 1), new THREE.MeshPhongMaterial({ color: 0xffffff, flatShading: true, shininess: 60 })); ball.castShadow = true; scene.add(ball);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), tilt = looks.map(() => 0);
  return (w: number, h: number, f: Frame, snap: boolean) => {
    if (canvas.width !== w || canvas.height !== h) { gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
    const c = camera(), s = f.s;
    s.players.forEach((p, i) => {
      const heading = Math.hypot(p.vx, p.vy) > 0.6 ? Math.atan2(-p.vy, p.vx) : p.team === 0 ? 0 : Math.PI;
      if (toy) { const g = toys[i]!, pace = Math.hypot(p.vx, p.vy); g.position.set(p.x, 0, p.y); g.rotation.y += Math.atan2(Math.sin(heading - g.rotation.y), Math.cos(heading - g.rotation.y)) * 0.15; tilt[i]! += ((p.stun > 0 ? 1.45 : 0) - tilt[i]!) * 0.2; g.rotation.z = -tilt[i]! - pace * 0.012 + Math.sin(f.t * 14 + i) * 0.03 * Math.min(1, pace / 4); return; }
      const r = men[i]!; r.root.rotation.set(0, 0, 0); r.arms.forEach((a) => a.rotation.set(0, 0, 0)); stride(r, f.phase[i]! / 13, Math.min(1, Math.hypot(p.vx, p.vy) / 5)); const bob = r.root.position.y; r.root.position.set(p.x, bob, p.y); r.root.rotation.y = heading; if (p.stun > 0) { r.root.rotation.z = 1.4; r.root.position.y = 0.3; }
    });
    ball.position.set(s.ball.x, (toy ? 0.55 : 0.32) + s.ball.z * (toy ? 0.2 : 0.9), s.ball.y); ball.rotation.z -= s.ball.vx * 0.03; ball.rotation.x += s.ball.vy * 0.03;
    const want = toy ? new THREE.Vector3(c.x - 2, 46, c.y + 40) : new THREE.Vector3(c.x - 15, 10.5, c.y + 15);
    eye.lerp(want, snap ? 1 : 0.12); look.lerp(new THREE.Vector3(c.x + (toy ? 0 : 6), 0.5, c.y - (toy ? 1 : 2)), snap ? 1 : 0.12);
    cam.position.copy(eye); cam.lookAt(look); sun.position.set(c.x - 20, 45, c.y + 25); sun.target.position.set(c.x, 0, c.y);
    gl.render(scene, cam);
  };
}
