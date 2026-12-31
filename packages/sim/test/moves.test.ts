import { describe, expect, it } from 'vitest';
import { createPlay, moveOf, MOVES, realSquad, specialReady, stepPlay, TEAMS, type MoveId, type PlayState } from '../src/index.ts';

const make = (move: MoveId, seed = 1, spotX = 85, spotY = 28, keeper = 5): PlayState =>
  createPlay({ seed, spotX, spotY, attack: 8, defense: 5, keeper, assist: 5, offside: false, moves: { attack: [move, null, null, null, null, null], defense: Array(6).fill(null), keeper: null } });
const empty = (s: PlayState) => { for (const p of s.players) if (p.role === 'defender') { p.x = 5; p.y = 2; p.stun = 999; } return s; };
const use = (s: PlayState) => stepPlay(s, [{ tick: s.tick, action: 'special', x: 0, y: 0 }]);
const goals = (move: MoveId, spotX = 85, spotY = 28) => { let g = 0; for (let i = 1; i <= 200; i++) { const s = empty(make(move, i, spotX, spotY)); use(s); while (!s.outcome) stepPlay(s, []); if (s.outcome.type === 'goal') g++; } return g / 200; };

describe('signature moves', () => {
  it('belong to players known for them', () => {
    const find = (n: string) => moveOf(TEAMS.flatMap((t) => realSquad(t.id)).find((c) => c.name === n)!)?.id;
    expect(['Thibault Boisvert', 'Hassan Saadi', 'Halvor Sundby', 'Fábio Sampaio', 'Ramiro Corrales', 'Maxence Rochefort', 'Pascal Bonnefoy', 'Hendrik Wouters'].map(find))
      .toEqual(['burst', 'curler', 'rocket', 'elastico', 'glide', 'laser', 'wall', 'reader']);
    // Keepers only get keeper moves, and outfield players never do.
    for (const t of TEAMS) for (const c of realSquad(t.id)) { const m = moveOf(c); if (m) expect(m.id === 'wall', `${c.name} ${m.id}`).toBe(c.pos === 'GK'); }
    for (const m of Object.values(MOVES)) expect(m.how.length).toBeGreaterThan(10);
  });
  it('can be used once per attack', () => {
    const s = empty(make('burst', 1, 40)); expect(specialReady(s)?.move).toBe('burst');
    use(s); expect(s.event?.kind).toBe('burst'); expect(specialReady(s)).toBeNull();
  });
  it('knock and run covers ground faster than a sprint', () => {
    const run = (special: boolean) => { const s = empty(make('burst', 1, 40)); stepPlay(s, [{ tick: 0, action: special ? 'special' : 'dodge', x: 1, y: 0 }]); for (let i = 0; i < 50; i++) stepPlay(s, []); return s.players[0]!.x; };
    expect(run(true)).toBeGreaterThan(run(false) + 1.5);
  });
  it('shots score often but not always, and only from range', () => {
    const c = goals('curler'), r = goals('rocket', 78, 34);
    console.log(JSON.stringify({ curler: c, rocket: r }));
    for (const g of [c, r]) { expect(g).toBeGreaterThan(0.4); expect(g).toBeLessThan(0.92); }
    expect(specialReady(make('curler', 1, 50))).toBeNull();
    expect(specialReady(make('rocket', 1, 50))).toBeNull();
  });
  it('elastico floors nearby defenders and the glide cannot be tackled', () => {
    const e = make('elastico'), d = e.players.find((p) => p.role === 'defender')!; d.x = e.players[0]!.x + 1.5; d.y = e.players[0]!.y; use(e); expect(d.stun).toBeGreaterThan(0.9);
    for (let seed = 1; seed <= 30; seed++) { const g = make('glide', seed, 40); for (const p of g.players) if (p.role === 'defender') { p.x = 41; p.y = 28; } use(g); for (let i = 0; i < 60; i++) stepPlay(g, []); expect(g.outcome).toBeNull(); }
  });
  it('a laser pass gets through a crowded lane', () => {
    let got = 0;
    for (let seed = 1; seed <= 40; seed++) { const s = make('laser', seed, 45, 34); const m = s.players[1]!; m.x = 65; m.y = 34; s.players.filter((p) => p.role === 'defender').forEach((p, i) => { p.x = 49 + i * 2; p.y = 34; }); use(s); for (let i = 0; i < 100 && s.ball.owner < 0 && !s.outcome; i++) stepPlay(s, []); if (s.ball.owner > 0) got++; }
    expect(got).toBeGreaterThan(30);
  });
  it('a great keeper and a great reader help the defense', () => {
    const rate = (keeper: MoveId | null) => { let g = 0; for (let i = 1; i <= 1000; i++) { const s = empty(createPlay({ seed: i, spotX: 85, spotY: 34, attack: 6, defense: 5, keeper: 5, moves: { attack: Array(6).fill(null), defense: Array(6).fill(null), keeper } })); const dy = 4.6, l = Math.hypot(20, dy); stepPlay(s, [{ tick: 0, action: 'kick', x: (20 / l) * 0.6, y: (dy / l) * 0.6 }]); while (!s.outcome) stepPlay(s, []); if (s.outcome.type === 'goal') g++; } return g; };
    expect(rate('wall')).toBeLessThan(rate(null) * 0.85);
  });
});
