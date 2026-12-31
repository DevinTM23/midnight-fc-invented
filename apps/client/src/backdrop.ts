/** Menu background: a packed stand at night in your team's colors, with floodlights and camera flashes. No pitch. */
export class Backdrop {
  private g: CanvasRenderingContext2D;
  private still = document.createElement('canvas');
  private w = 0; private h = 0; private top = 0;
  private colors: [string, string] = ['#ffd23f', '#1f2f86'];
  private flashes: { x: number; y: number; t: number }[] = [];
  private last = 0;
  private calm = matchMedia('(prefers-reduced-motion: reduce)');
  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d')!;
    this.resize();
  }
  setColors(shirt: string, shorts: string) {
    if (this.colors[0] === shirt && this.colors[1] === shorts) return;
    this.colors = [shirt, shorts];
    this.paint();
  }
  resize() {
    const scale = Math.max(2, Math.round(Math.min(innerWidth / 320, innerHeight / 200)));
    this.w = this.canvas.width = this.still.width = Math.ceil(innerWidth / scale);
    this.h = this.canvas.height = this.still.height = Math.ceil(innerHeight / scale);
    this.paint();
  }
  private paint() {
    const { w, h } = this, g = this.still.getContext('2d')!;
    const top = this.top = Math.round(h * 0.34);
    ['#070b24', '#0a1030', '#0d153c', '#111b49', '#152256'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, Math.round((top * i) / 5), w, h); });
    g.fillStyle = '#7c88bd';
    for (let i = 0; i < 50; i++) g.fillRect(Math.random() * w, Math.random() * top * 0.8, 1, 1);
    // Roof line, then the stand in tiers
    g.fillStyle = '#060919'; g.fillRect(0, top - 6, w, 6);
    g.fillStyle = '#2b3566'; for (let x = 0; x < w; x += 12) g.fillRect(x, top - 6, 1, 6);
    g.fillStyle = '#0a0f2b'; g.fillRect(0, top, w, h - top);
    const [a, b] = this.colors, skins = ['#f1c29a', '#c98d5e', '#8a5a3a', '#5e3a25'];
    for (let y = top + 3, row = 0; y < h; y += 5, row++) {
      if (row % 9 === 8) { g.fillStyle = '#060919'; g.fillRect(0, y, w, 4); continue; }
      for (let x = (row % 2) * 2; x < w; x += 4) {
        if (Math.floor((x + row) / 46) !== Math.floor((x + row - 4) / 46)) continue; // stairs
        const r = Math.random();
        g.fillStyle = r < 0.5 ? a : r < 0.72 ? b : r < 0.86 ? '#3a4474' : '#1b2350';
        g.fillRect(x, y + 1, 3, 3);
        g.fillStyle = skins[Math.floor(Math.random() * 4)]!; g.fillRect(x + 1, y - 1, 1, 2);
      }
    }
    // Darker towards the bottom so panels and text stay clear.
    for (let y = top; y < h; y += 2) { g.fillStyle = `rgba(7,11,36,${0.45 + 0.35 * ((y - top) / (h - top))})`; g.fillRect(0, y, w, 2); }
    // Floodlights
    for (const x of [w * 0.1, w * 0.9]) {
      g.fillStyle = '#2b3566'; g.fillRect(x, top * 0.35, 2, top * 0.65);
      g.fillStyle = 'rgba(255,246,200,.06)';
      for (let i = 0; i < 8; i++) g.fillRect(x - 10 - i * 9, top * 0.35 + i * h * 0.08, 22 + i * 18, h * 0.08);
      g.fillStyle = '#fff6c8'; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) g.fillRect(x - 8 + i * 5, top * 0.35 - 9 + j * 5, 4, 4);
    }
    this.last = 0;
  }
  draw(now: number) {
    if (now - this.last < 90) return;
    this.last = now;
    this.g.drawImage(this.still, 0, 0);
    if (this.calm.matches) return;
    if (Math.random() < 0.35) this.flashes.push({ x: Math.random() * this.w, y: this.top + 4 + Math.random() * (this.h - this.top), t: now });
    this.flashes = this.flashes.filter((f) => now - f.t < 260);
    for (const f of this.flashes) {
      this.g.fillStyle = now - f.t < 110 ? '#ffffff' : '#aab4e6';
      this.g.fillRect(f.x - 1, f.y, 3, 1); this.g.fillRect(f.x, f.y - 1, 1, 3);
    }
  }
}
