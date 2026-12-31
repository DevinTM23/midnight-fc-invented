import * as THREE from 'three';
import { LAND, LAND_H, LAND_W } from './land.ts';

/** Seconds from the first view of the planet to dropping into the clouds. */
export const SPACE = 2.5;
const smooth = (t: number) => { const u = Math.min(1, Math.max(0, t)); return u * u * u * (u * (u * 6 - 15) + 10); };
const noise = (x: number, y: number) => { const s = Math.sin(x * 12.99 + y * 78.23) * 43758.5453; return s - Math.floor(s); };
/** Smooth noise that joins up around the globe. */
const cloud = (x: number, y: number, size: number, wrap: number) => { const a = x / size, b = y / size, i = Math.floor(a), j = Math.floor(b), n = wrap / size, f = (v: number) => v * v * (3 - 2 * v), u = f(a - i), v = f(b - j), at = (p: number, q: number) => noise(((p % n) + n) % n, q); return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };

/** The planet with real coastlines, turning to face one place as the camera falls towards it. */
export function earth(lat: number, lon: number, color: string) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x02040f);
  const land = new Uint8Array(LAND_W * LAND_H); { let at = 0, v = 0; for (const r of LAND.split(' ')) { const n = parseInt(r, 36); if (v) land.fill(1, at, at + n); at += n; v ^= 1; } }
  const K = 3, map = document.createElement('canvas'); map.width = LAND_W * K; map.height = LAND_H * K; const g = map.getContext('2d')!, img = g.createImageData(map.width, map.height);
  const isLand = (x: number, y: number) => land[Math.min(LAND_H - 1, Math.max(0, y)) * LAND_W + ((x % LAND_W) + LAND_W) % LAND_W]!;
  for (let y = 0; y < map.height; y++) for (let x = 0; x < map.width; x++) {
    // Soften the coast between map cells, then color by climate
    const fx = x / K - 0.5, fy = y / K - 0.5, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, share = (isLand(i, j) * (1 - u) + isLand(i + 1, j) * u) * (1 - v) + (isLand(i, j + 1) * (1 - u) + isLand(i + 1, j + 1) * u) * v;
    const la = Math.abs(90 - (y / map.height) * 180), lo = (x / map.width) * 360 - 180, no = y < map.height / 2, n = cloud(x, y, 24, map.width) * 0.6 + cloud(x, y, 8, map.width) * 0.4, o = (y * map.width + x) * 4; let c: [number, number, number];
    const edge = (n - 0.5) * 9, dry = no ? (lo > -18 && lo < 62 && la + edge > 15 && la + edge < 32) || (lo > 50 && lo < 76 && la + edge > 24 && la < 38) || (lo > -117 && lo < -102 && la + edge > 24 && la + edge < 40) || (lo > 78 && lo < 110 && la + edge > 37 && la + edge < 46) : (lo > 114 && lo < 146 && la + edge > 18 && la + edge < 31) || (lo > 12 && lo < 24 && la + edge > 17 && la < 30) || (lo > -72 && lo < -66 && la > 16 && la < 30);
    if (share > 0.42 + n * 0.16) c = la + edge > 68 ? [226, 234, 240] : dry ? [176 + n * 44, 150 + n * 32, 98] : la + edge > 52 ? [74 + n * 40, 104 + n * 30, 66] : la + edge > 26 ? [72 + n * 50, 118 + n * 30, 58] : [44 + n * 30, 110 + n * 36, 48];
    else { const shore = share > 0.08 ? 26 : 0; c = la > 74 ? [196, 214, 228] : [14 + shore, 52 + n * 16 + shore * 1.4, 118 + n * 22 + shore * 1.2]; }
    img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(map); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const sky = document.createElement('canvas'); sky.width = 768; sky.height = 384; const s = sky.getContext('2d')!, puff = s.createImageData(768, 384);
  for (let y = 0; y < 384; y++) for (let x = 0; x < 768; x++) { const n = cloud(x, y * 1.6, 96, 768) * 0.5 + cloud(x, y * 1.6, 32, 768) * 0.3 + cloud(x, y * 1.4, 12, 768) * 0.2, o = (y * 768 + x) * 4; puff.data[o] = puff.data[o + 1] = puff.data[o + 2] = 255; puff.data[o + 3] = Math.max(0, Math.min(1, (n - 0.52) * 5)) * 200; }
  s.putImageData(puff, 0, 0); const veil = new THREE.CanvasTexture(sky);

  const globe = new THREE.Group(), spin = new THREE.Group(); globe.add(spin); scene.add(globe);
  spin.add(new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshPhongMaterial({ map: tex, shininess: 12, specular: 0x223344 })));
  const clouds = new THREE.Mesh(new THREE.SphereGeometry(1.012, 64, 48), new THREE.MeshLambertMaterial({ map: veil, transparent: true, depthWrite: false })); spin.add(clouds);
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1.06, 48, 32), new THREE.MeshBasicMaterial({ color: 0x5aa6ff, transparent: true, opacity: 0.16, side: THREE.BackSide, blending: THREE.AdditiveBlending, depthWrite: false })));
  scene.add(new THREE.AmbientLight(0x8fa6d8, 0.9)); const sun = new THREE.DirectionalLight(0xfff3dc, 2.6); sun.position.set(-2.4, 1.6, 4); scene.add(sun);
  const dust: number[] = []; for (let i = 0; i < 900; i++) { const a = noise(i, 1) * 6.283, z = noise(i, 2) * 2 - 1, r = Math.sqrt(1 - z * z); dust.push(Math.cos(a) * r * 60, z * 60, Math.sin(a) * r * 60); }
  scene.add(new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(dust, 3)), new THREE.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false })));
  // A pin on the city
  const phi = THREE.MathUtils.degToRad(90 - lat), theta = THREE.MathUtils.degToRad(lon + 180), place = new THREE.Vector3(-Math.cos(theta) * Math.sin(phi), Math.cos(phi), Math.sin(theta) * Math.sin(phi));
  const pin = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color, transparent: true, side: THREE.DoubleSide, depthWrite: false }), dot = new THREE.Mesh(new THREE.CircleGeometry(0.011, 20), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })), ring = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.027, 32), glow);
  pin.add(dot, ring); pin.position.copy(place).multiplyScalar(1.016); pin.lookAt(place.clone().multiplyScalar(3)); spin.add(pin);
  // Turning the globe by these brings the city to the front, with north up
  const yaw = -Math.atan2(place.x, place.z), pitch = Math.asin(place.y);
  return {
    scene,
    draw(cam: THREE.PerspectiveCamera, t: number) {
      const turn = smooth(t / (SPACE * 0.72)), fall = smooth((t - 0.45) / (SPACE - 0.45));
      globe.rotation.set(pitch * turn, 0, 0);
      spin.rotation.y = yaw - (1 - turn) * 1.9; clouds.rotation.y = t * 0.02;
      const height = 2.6 * Math.pow(0.035, fall); // even-feeling zoom: each moment closes the same share of the gap
      cam.position.set((1 - turn) * 0.5, (1 - turn) * 0.35, 1 + height); cam.near = 0.01; cam.far = 200; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
      const size = Math.min(1, height * 0.9), beat = (t * 1.3) % 1; dot.scale.setScalar(size); ring.scale.setScalar(size * (1 + beat * 1.6)); glow.opacity = (1 - beat) * 0.95;
    },
  };
}
