import { GOAL, isOffside, offsideLine, passTarget, PITCH, previewKick, TUNE, type Look as PlayerLook, type PlayState } from '@pixel-pitch/sim';
import { extra, sprite, SPRITE_H, SPRITE_W, type Kit, type Pose } from './sprites.ts';

/** Pixels per metre. Height is squashed for the side-on view. */
export const PX = 7;
export const PY = 5;
const MARGIN = 34;
/** Radius of the pull-back circle, in screen pixels. */
const GRAB_PX = 36;

export interface Look { attack: Kit; defense: Kit; keeper: Kit; /** They attack to the left. */ mirror: boolean;
  /** Player names in pitch order; empty to hide them. */
  names: readonly string[]; /** Pitch positions of the very quick, who get a bolt. */ quick: readonly boolean[];
  /** How each player looks, in pitch order. */
  people: readonly PlayerLook[] }

export class Renderer {
  private g: CanvasRenderingContext2D;
  /** Names are drawn at full resolution on their own layer so they stay readable. */
  private text: CanvasRenderingContext2D;
  showCircles = true;
  /** Where the pull-back is, relative to the player, in screen pixels. */
  pull: { x: number; y: number } | null = null;
  private scale = 1; private ox = 0; private oy = 0;
  private camX = 0; private camY = 0; private fresh = true;
  constructor(private canvas: HTMLCanvasElement, private labels: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
    this.text = labels.getContext('2d')!;
    this.resize();
  }
  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    // Whole device pixels keep the art crisp; the floor keeps players readable on upright phones.
    const dpr = window.devicePixelRatio || 1;
    const scale = Math.max(1, Math.round(Math.max(1.6, Math.min(w / 300, h / 190)) * dpr)) / dpr;
    this.scale = scale;
    this.canvas.width = Math.ceil(w / scale);
    this.canvas.height = Math.ceil(h / scale);
    this.canvas.style.width = `${this.canvas.width * scale}px`;
    this.canvas.style.height = `${this.canvas.height * scale}px`;
    this.labels.width = Math.round(w * dpr); this.labels.height = Math.round(h * dpr);
    this.text.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.g.imageSmoothingEnabled = false;
    this.fresh = true;
  }
  snap() { this.fresh = true; }

  /** The ball carrier's centre on screen if the point is inside their circle, with room for a thumb. */
  grab(s: PlayState, x: number, y: number): { x: number; y: number } | undefined {
    const p = s.players[s.ball.owner];
    if (!p) return undefined;
    const at = { x: (this.ox + p.x * PX) * this.scale, y: (this.oy + p.y * PY - 5) * this.scale };
    return Math.hypot(x - at.x, y - at.y) <= GRAB_PX * 1.35 ? at : undefined;
  }

  draw(s: PlayState, look: Look) {
    const g = this.g;
    g.save();
    if (look.mirror) { g.translate(this.canvas.width, 0); g.scale(-1, 1); }
    this.scene(s, look);
    g.restore();
    this.tags(s, look);
  }

  private tags(s: PlayState, look: Look) {
    const c = this.text, w = innerWidth;
    c.clearRect(0, 0, w, innerHeight);
    if (!look.names.length) return;
    const size = w < 500 ? 10 : 12;
    c.font = `700 ${size}px ui-monospace, Menlo, Consolas, monospace`;
    c.textAlign = 'center'; c.textBaseline = 'top'; c.lineJoin = 'round'; c.lineWidth = 3;
    const mine = look.mirror ? 1 : 0, placed: { x: number; y: number; w: number }[] = [];
    // The player on the ball first, then your team; names that would overlap an earlier one move down, then give way.
    const order = s.players.slice().sort((a, b) => Number(b.id === s.ball.owner) - Number(a.id === s.ball.owner) || Number(b.team === mine) - Number(a.team === mine) || a.id - b.id);
    for (const p of order) {
      const name = look.names[p.role === 'keeper' ? 12 : p.id];
      if (!name) continue;
      const vx = (this.ox + p.x * PX) * this.scale, x = look.mirror ? this.canvas.width * this.scale - vx : vx, width = c.measureText(name).width;
      let y = (this.oy + p.y * PY + 2) * this.scale;
      const hits = () => placed.some((q) => Math.abs(q.x - x) < (q.w + width) / 2 + 2 && Math.abs(q.y - y) < size);
      if (hits()) y += size;
      if (hits() || x < -40 || x > w + 40) continue;
      placed.push({ x, y, w: width });
      c.globalAlpha = p.team === mine || p.id === s.ball.owner ? 1 : 0.72;
      c.strokeStyle = 'rgba(8,24,16,.85)'; c.strokeText(name, x, y);
      c.fillStyle = p.id === s.ball.owner ? '#ffd23f' : '#ffffff'; c.fillText(name, x, y);
      if (look.quick[p.id] && p.role !== 'keeper') {
        const bx = x + width / 2 + 4, by = y - 1, u = size / 10;
        c.beginPath();
        for (const [px, py] of [[4, 0], [0, 6], [3, 6], [2, 11], [7, 4], [4, 4], [6, 0]] as const) c.lineTo(bx + px * u, by + py * u);
        c.closePath(); c.stroke(); c.fillStyle = '#5ff0ff'; c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  private scene(s: PlayState, look: Look) {
    const { g, canvas: { width: w, height: h } } = this;
    const worldW = PITCH.length * PX, worldH = PITCH.width * PY;
    const limit = (v: number, view: number, world: number) =>
      view > world + 2 * MARGIN ? (world - view) / 2 : Math.min(world + MARGIN - view, Math.max(-MARGIN, v));
    const tx = limit(s.ball.x * PX - w * 0.34, w, worldW), ty = limit((s.restart === 'corner' ? (s.ball.y + PITCH.width / 2) / 2 : s.ball.y) * PY - h * 0.52, h, worldH);
    const ease = this.fresh ? 1 : 0.1;
    this.fresh = false;
    this.camX += (tx - this.camX) * ease; this.camY += (ty - this.camY) * ease;
    const ox = -Math.round(this.camX), oy = -Math.round(this.camY);
    this.ox = ox; this.oy = oy;
    const X = (m: number) => ox + Math.round(m * PX), Y = (m: number) => oy + Math.round(m * PY);

    // Grass
    g.fillStyle = '#23713a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 21; i++) {
      g.fillStyle = i % 2 ? '#2f8f49' : '#2a8442';
      g.fillRect(X(i * 5), Y(0), 5 * PX, worldH);
    }
    // Lines
    g.fillStyle = '#d9f2dc';
    const box = (x0: number, y0: number, x1: number, y1: number) => {
      const a = X(x0), b = Y(y0), c = X(x1), d = Y(y1);
      g.fillRect(a, b, c - a + 1, 1); g.fillRect(a, d, c - a + 1, 1);
      g.fillRect(a, b, 1, d - b + 1); g.fillRect(c, b, 1, d - b + 1);
    };
    box(0, 0, 105, 68); box(0, 13.84, 16.5, 54.16); box(88.5, 13.84, 105, 54.16);
    box(0, 24.84, 5.5, 43.16); box(99.5, 24.84, 105, 43.16);
    g.fillRect(X(52.5), Y(0), 1, worldH); g.fillRect(X(94), Y(34), 2, 2);
    for (let a = 0; a < 120; a++) {
      const r = (a / 120) * Math.PI * 2;
      g.fillRect(X(52.5 + Math.cos(r) * 9.15), Y(34 + Math.sin(r) * 9.15), 1, 1);
    }
    // Offside line while you are choosing a pass
    if (s.aim && s.offsideOn && !s.restart && !s.penalty) {
      g.fillStyle = 'rgba(255,120,100,.7)';
      for (let y = 0; y < 68; y += 1.6) g.fillRect(X(offsideLine(s)), Y(y), 1, 3);
    }
    this.goal(X, Y, s);

    // Magnet circles, then aim
    const target = s.aim ? passTarget(s, s.aim.x, s.aim.y) : s.ball.target;
    if (this.showCircles && s.assist > 0) {
      for (const p of s.players) {
        if (p.team !== 0 || p.id === s.ball.owner || (!s.aim && p.id !== target)) continue;
        const on = p.id === target;
        const off = s.aim !== null && isOffside(s, p);
        g.fillStyle = off ? '#ff5a48' : on ? '#ffd23f' : 'rgba(255,255,255,.55)';
        for (let i = 0; i < 28; i++) {
          const r = (i / 28) * Math.PI * 2, size = on || off ? 2 : 1;
          g.fillRect(X(p.x + Math.cos(r) * s.assist), Y(p.y + Math.sin(r) * s.assist), size, size);
        }
      }
    }
    if (s.aim) {
      const pts = previewKick(s, s.aim.x, s.aim.y);
      pts.forEach((p, i) => {
        g.fillStyle = i === pts.length - 1 ? '#ffd23f' : '#ffffff';
        const r = i === pts.length - 1 ? 3 : 2;
        g.fillRect(X(p.x), Y(p.y), r, r);
      });
    }
    const holder = s.players[s.ball.owner];
    if (holder && !s.outcome && !look.mirror) {
      const cx = X(holder.x), cy = Y(holder.y) - 5, r = GRAB_PX / this.scale;
      g.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2;
        g.fillRect(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), 1, 1);
      }
      if (this.pull) {
        // The sling: from the player straight back to the mouse or finger.
        const dx = this.pull.x / this.scale, dy = this.pull.y / this.scale, n = Math.max(2, Math.round(Math.hypot(dx, dy) / 4));
        g.fillStyle = '#15151c';
        for (let i = 1; i <= n; i++) g.fillRect(Math.round(cx + (dx * i) / n) - 1, Math.round(cy + (dy * i) / n) - 1, 3, 3);
        g.fillStyle = '#ffd23f';
        for (let i = 1; i <= n; i++) g.fillRect(Math.round(cx + (dx * i) / n), Math.round(cy + (dy * i) / n), 1, 1);
        g.fillRect(Math.round(cx + dx) - 2, Math.round(cy + dy) - 2, 5, 5);
      }
    }
    // Shadows, then players back to front
    g.fillStyle = 'rgba(8,40,20,.45)';
    for (const p of s.players) g.fillRect(X(p.x) - 3, Y(p.y) - 1, 7, 2);
    if (s.ball.owner < 0) g.fillRect(X(s.ball.x) - 1, Y(s.ball.y), 3, 1);
    const order = s.players.slice().sort((a, b) => a.y - b.y);
    let ballDrawn = false;
    const ball = () => {
      ballDrawn = true;
      const x = X(s.ball.x) - 1, y = Y(s.ball.y) - 3 - Math.round(Math.min(s.ball.z, 3) * 2.5);
      g.fillStyle = '#15151c'; g.fillRect(x - 1, y, 5, 3); g.fillRect(x, y - 1, 3, 5);
      g.fillStyle = '#ffffff'; g.fillRect(x, y, 3, 3);
    };
    for (const p of order) {
      if (!ballDrawn && s.ball.y < p.y) ball();
      const moving = Math.hypot(p.vx, p.vy) > 0.8;
      const flying = p.id === s.bicycle?.id || (p.team === 0 && p.stun > TUNE.bikeDown - 0.45);
      const pose: Pose = flying ? 'bike' : p.stun > 0 ? 'down' : !moving ? 'stand' : Math.floor(s.time * 9 + p.id) % 2 ? 'runA' : 'runB';
      if (p.role === 'keeper') {
        const saved = s.outcome?.type === 'saved', diving = !saved && p.stun <= 0 && s.ball.shot && Math.abs(p.vy) > 0.6;
        const pose: Pose = saved ? 'keepHold' : diving || p.stun > 0 ? 'keepDive' : Math.floor(s.time * 4) % 2 ? 'keepA' : 'keepB';
        const img = sprite(look.keeper, look.people[12] ?? extra(p.id), pose, !diving);
        g.save();
        g.translate(X(p.x), Y(p.y));
        if (p.stun > 0) { g.rotate(Math.PI / 2); g.drawImage(img, -(img.width >> 1) - 3, -(img.height >> 1)); } // on the ground after a parry
        // The dive art points up the screen, so turn it over for a dive the other way.
        else if (diving) { g.translate(0, -5); if (p.vy > 0) g.scale(1, -1); g.drawImage(img, -(img.width >> 1), -img.height + 4); }
        else g.drawImage(img, -(img.width >> 1), -img.height);
        g.restore();
        continue;
      }
      const flip = p.team === 0 ? p.vx < -0.5 : p.vx < 0.5;
      const kit = p.team === 0 ? look.attack : look.defense;
      g.drawImage(sprite(kit, look.people[p.id] ?? extra(p.id), pose, flip), X(p.x) - (SPRITE_W >> 1), Y(p.y) - SPRITE_H - (flying ? 5 : 0));
      if (p.id === s.ball.owner) {
        const x = X(p.x), y = Y(p.y) - SPRITE_H - 6;
        g.fillStyle = '#ffffff'; g.fillRect(x - 2, y, 5, 1); g.fillRect(x - 1, y + 1, 3, 1); g.fillRect(x, y + 2, 1, 1);
      }
    }
    if (!ballDrawn) ball();
  }

  private goal(X: (m: number) => number, Y: (m: number) => number, s: PlayState) {
    const g = this.g, lift = 16, depth = 14, ago = s.event?.kind === 'post' ? s.tick - s.event.tick : 99;
    // The whole frame rattles when it is hit, and the post that took it flashes.
    const shake = ago < 26 ? ((ago >> 1) % 2 ? 1 : -1) * (ago < 12 ? 2 : 1) : 0, x = X(105) + shake, top = Y(GOAL.top), bottom = Y(GOAL.bottom);
    g.fillStyle = 'rgba(255,255,255,.28)';
    for (let i = 0; i <= depth; i += 3) g.fillRect(x + i, top - lift + i / 2, 1, bottom - top + lift - i / 2);
    for (let y = top - lift + 2; y < bottom; y += 3) g.fillRect(x, y, depth, 1);
    const post = (y: number, hit: boolean) => {
      g.fillStyle = 'rgba(8,40,20,.5)'; g.fillRect(x - 3, y - 1, 8, 3);
      g.fillStyle = '#9aa6b8'; g.fillRect(x + 2, y - lift, 1, lift + 1);
      g.fillStyle = hit ? '#ffd23f' : '#ffffff'; g.fillRect(x - 1, y - lift, 3, lift + 1);
      if (!hit) return;
      const r = 4 + ago * 0.7;
      for (let i = 0; i < 9; i++) { const q = 1.7 + (i / 8) * 2.9; g.fillRect(Math.round(x + Math.cos(q) * r), Math.round(y - 5 + Math.sin(q) * r), 2, 2); }
    };
    const near = Math.abs(s.ball.y - GOAL.top) < Math.abs(s.ball.y - GOAL.bottom), lit = ago < 16;
    g.fillStyle = '#ffffff'; g.fillRect(x - 1, top - lift, 3, bottom - top); g.fillStyle = '#9aa6b8'; g.fillRect(x + 2, top - lift, 1, bottom - top);
    post(top, lit && near); post(bottom, lit && !near);
  }
}
