import { describe, expect, it } from 'vitest';
import { Gestures } from '../src/input.ts';

describe('gestures', () => {
  it('drag back then release kicks the opposite way', () => {
    const g = new Gestures();
    g.down(1, 200, 100, 0);
    g.move(1, 141, 100);
    expect(g.poll(200)[0]).toMatchObject({ action: 'aim' });
    g.up(1, 141, 100, 300);
    const k = g.poll(300).at(-1)!;
    expect(k.action).toBe('kick');
    expect(k.x).toBeCloseTo(0.5);
    expect(k.y).toBeCloseTo(0);
  });
  it('a quick swipe dodges in the swipe direction', () => {
    const g = new Gestures();
    g.down(1, 100, 100, 0); g.move(1, 100, 60); g.up(1, 100, 60, 90);
    expect(g.poll(90)).toEqual([{ action: 'dodge', x: 0, y: -1 }]);
  });
  it('a cancelled touch never kicks', () => {
    const g = new Gestures();
    g.down(1, 200, 100, 0); g.move(1, 100, 100); g.poll(200); g.cancel();
    expect(g.poll(210).map((a) => a.action)).toEqual(['cancel']);
    g.up(1, 100, 100, 220);
    expect(g.poll(230)).toEqual([]);
  });
  it('a tiny drag cancels instead of kicking', () => {
    const g = new Gestures();
    g.down(1, 200, 100, 0); g.move(1, 150, 100); g.poll(200); g.move(1, 197, 100); g.up(1, 197, 100, 400);
    expect(g.poll(400).at(-1)!.action).toBe('cancel');
  });
  it('pulling from the circle aims at once, from the centre of the player', () => {
    const g = new Gestures();
    g.down(1, 210, 105, 0, { x: 200, y: 100 });
    expect(g.poll(5)).toEqual([]);
    g.move(1, 141, 100);
    const a = g.poll(20)[0]!;
    expect(a.action).toBe('aim');
    expect(a.x).toBeCloseTo(0.5); expect(a.y).toBeCloseTo(0);
    expect(g.pull()).toEqual({ x: -59, y: 0 });
    g.up(1, 141, 100, 60);
    expect(g.poll(60).at(-1)!.action).toBe('kick');
  });
  it('a short pull from the circle is a soft kick, not a cancel', () => {
    const g = new Gestures();
    g.down(1, 200, 100, 0, { x: 200, y: 100 });
    g.move(1, 186, 100); g.up(1, 186, 100, 50);
    const k = g.poll(50).at(-1)!;
    expect(k.action).toBe('kick');
    expect(k.x).toBeGreaterThan(0); expect(k.x).toBeLessThan(0.1);
  });
  it('a plain tap on the circle does nothing', () => {
    const g = new Gestures();
    g.down(1, 215, 100, 0, { x: 200, y: 100 }); g.up(1, 215, 100, 50);
    expect(g.poll(50).some((a) => a.action === 'kick' || a.action === 'dodge')).toBe(false);
  });
  it('ignores a second finger', () => {
    const g = new Gestures();
    g.down(1, 200, 100, 0); g.down(2, 10, 10, 10); g.move(2, 300, 300); g.move(1, 141, 100);
    expect(g.poll(200)[0]!.x).toBeCloseTo(0.5);
  });
  it('aims by finger travel, so a resize mid-aim changes nothing', () => {
    const g = new Gestures();
    g.down(1, 700, 300, 0); g.move(1, 641, 300);
    const before = g.poll(200)[0]!;
    g.move(1, 641, 300);
    expect(g.poll(260)[0]).toEqual(before);
  });
});
