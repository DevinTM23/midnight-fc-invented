import { botInputs, createBot, createPlay, stepPlay, teamEleven, TEAMS, TICK, type Bot, type PlayState } from '@pixel-pitch/sim';
import { h } from '../dom.ts';
import { matchKits } from '../kits.ts';
import { Renderer } from '../render.ts';
import { comic, follow, neon, paper, type Draw, type Frame } from './flat.ts';
import { solid } from './solid.ts';

/** One attack, played by the computer, drawn in every style at once. */
const us = teamEleven(TEAMS.find((t) => t.name === 'Madrid Herons')!.id), them = teamEleven(TEAMS.find((t) => t.name === 'London Lanterns')!.id);
const looks = [...us.attackers, ...them.defenders, them.goalie].map((c) => c.look);
let seed = 11, play: PlayState, bot: Bot, over = 0, slow = false, snap = true;
const phase = looks.map((_, i) => i), trail: Frame['trail'] = [];
function begin() {
  play = createPlay({ seed: seed++, spotX: 58, spotY: 34, attack: 9, defense: 5, keeper: 5, assist: 4, aimSpeed: 1, pace: us.pace && { attack: us.pace.attack, defense: them.pace!.defense } });
  bot = createBot(seed * 7, 9); over = 0; snap = true; trail.length = 0;
}
begin();

const STYLES: { name: string; about: string; draw?: Draw; solid?: boolean; toy?: boolean; now?: boolean }[] = [
  { name: 'A. Night pixel', about: 'What the game has now. Small, clear, retro. Closest to classic handheld games.', now: true },
  { name: 'B. Voxel 3D', about: 'The look of your intro, for the whole match. A low camera chases the play and players run with real strides.', solid: true },
  { name: 'C. Paper cut-out', about: 'Layered card with soft shadows and puppet limbs, moving in little steps. Warm and handmade.', draw: paper },
  { name: 'D. Neon night', about: 'Glowing outlines, light trails and a grid pitch. Fast and arcade-like. Faces and skin are not shown.', draw: neon },
  { name: 'E. Comic ink', about: 'Big heads, thick wobbly outlines, speed lines and a burst on every kick. The most personality.', draw: comic },
  { name: 'F. Tabletop', about: 'Glossy toy figures sliding on a wooden table, seen from above. Easiest to read the whole pitch.', solid: true, toy: true },
];
type Paint = (f: Frame) => void;
const paints: Paint[] = STYLES.map((st) => {
  const canvas = h('canvas', { role: 'img', 'aria-label': `${st.name} preview` }), fig = h('figure', {}, canvas);
  const zoom = h('button', { type: 'button', onclick: () => { fig.classList.toggle('big'); zoom.textContent = fig.classList.contains('big') ? 'Smaller' : 'Bigger'; fig.scrollIntoView({ block: 'nearest' }); } }, 'Bigger');
  fig.append(h('figcaption', {}, h('h2', {}, st.name), h('p', {}, st.about), zoom));
  document.getElementById('grid')!.append(fig);
  const size = () => { const r = Math.min(2, devicePixelRatio || 1); return [Math.round(canvas.clientWidth * r), Math.round((canvas.clientWidth * r * 9) / 16)] as const; };
  if (st.solid) { const draw = solid(canvas, looks, !!st.toy); return (f) => { const [w, hh] = size(); draw(w, hh, f, snap); }; }
  if (st.now) {
    // The real renderer, drawn off screen at its own size and copied in.
    const pitch = h('canvas'), labels = h('canvas'), r = new Renderer(pitch, labels), k = matchKits(TEAMS.find((t) => t.name === 'Madrid Herons')!.id, TEAMS.find((t) => t.name === 'London Lanterns')!.id), g = canvas.getContext('2d')!;
    r.showCircles = false;
    return (f) => { const [w, hh] = size(); if (canvas.width !== w) { canvas.width = w; canvas.height = hh; } if (snap) r.snap(); r.draw(f.s, { attack: k.players[0], defense: k.players[1], keeper: k.keeper, mirror: false, names: [], quick: [], people: looks }); g.imageSmoothingEnabled = false; const pw = Math.min(pitch.width, (pitch.height * 16) / 9), ph = (pw * 9) / 16; g.drawImage(pitch, (pitch.width - pw) * 0.3, (pitch.height - ph) / 2, pw, ph, 0, 0, w, hh); };
  }
  const g = canvas.getContext('2d')!;
  return (f) => { const [w, hh] = size(); if (canvas.width !== w || canvas.height !== hh) { canvas.width = w; canvas.height = hh; } g.save(); st.draw!(g, w, hh, f); g.restore(); };
});
document.getElementById('next')!.addEventListener('click', begin);
document.getElementById('slow')!.addEventListener('click', (e) => { slow = !slow; (e.currentTarget as HTMLElement).textContent = slow ? 'Normal speed' : 'Slow motion'; });

let prev = performance.now(), debt = 0, clock = 0;
function frame(now: number) {
  const dt = Math.min(0.05, (now - prev) / 1000) * (slow ? 0.3 : 1); prev = now; debt += dt; clock += dt;
  while (debt >= TICK) {
    debt -= TICK;
    if (play.outcome) { over += TICK; if (over > 1.4) begin(); continue; }
    stepPlay(play, botInputs(bot, play));
    play.players.forEach((p, i) => { phase[i]! += Math.hypot(p.vx, p.vy) * TICK * 2.1; });
    trail.push({ x: play.ball.x, y: play.ball.y }); if (trail.length > 26) trail.shift();
  }
  follow(play, snap);
  for (const paint of paints) paint({ s: play, t: clock, looks, phase, trail });
  snap = false;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
