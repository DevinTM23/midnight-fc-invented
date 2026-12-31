import { describe, expect, it } from 'vitest';
import { botInputs, createBot, createPlay, stepPlay } from '@pixel-pitch/sim';
import { cuts, lengthOf, Tape } from '../src/tape.ts';

const record = (seed: number) => { const s = createPlay({ seed, spotX: 60, spotY: 30, attack: 9, defense: 3, assist: 3, aimSpeed: 1, keeper: 2, offside: false }), bot = createBot(seed, 9), tape = new Tape(); while (!s.outcome) { stepPlay(s, botInputs(bot, s)); tape.record(s); } return { s, tape }; };
describe('the replay', () => {
  it('records everyone up to the end, and never too much', () => {
    for (let seed = 1; seed < 40; seed++) { const { s, tape } = record(seed), last = tape.moments.at(-1)!; expect(tape.moments.length).toBeLessThanOrEqual(330); expect(last.x).toEqual(s.players.map((p) => p.x)); expect(tape.goal).toBe(s.outcome!.type === 'goal'); }
  });
  it('is short, forwards, and inside the recording', () => {
    for (let seed = 1; seed < 40; seed++) { const { tape } = record(seed); if (!tape.worth) continue; const list = cuts(tape.moments, tape.goal); expect(lengthOf(list)).toBeLessThan(10); for (const c of list) { expect(c.from).toBeGreaterThanOrEqual(0); expect(c.to).toBeGreaterThan(c.from); } }
  });
  it('starts afresh when cleared', () => { const { tape } = record(3); tape.clear(); expect(tape.worth).toBe(false); expect(tape.goal).toBe(false); });
});
