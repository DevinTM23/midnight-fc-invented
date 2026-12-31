import { describe, expect, it } from 'vitest';
import { Gestures } from '../src/input.ts';
import { DEFAULTS, parseSettings } from '../src/settings.ts';

describe('settings', () => {
  it('falls back to defaults for missing or broken data', () => {
    expect(parseSettings(null)).toEqual(DEFAULTS);
    expect(parseSettings('{oops')).toEqual(DEFAULTS);
    expect(parseSettings('null')).toEqual(DEFAULTS);
  });
  it('keeps good values, limits extremes, ignores wrong types', () => {
    expect(parseSettings('{"aim":1.5,"magnet":99,"swipe":"fast","circles":false}'))
      .toEqual({ ...DEFAULTS, aim: 1.5, magnet: 3.5, circles: false });
  });
  it('limits goalkeeper ability to 1 to 10', () => {
    expect(parseSettings('{"keeper":50}').keeper).toBe(10);
    expect(parseSettings('{"keeper":-3}').keeper).toBe(1);
  });
  it('higher aim sensitivity needs less drag', () => {
    const power = (sens: number) => {
      const g = new Gestures(); g.aimSensitivity = sens;
      g.down(1, 200, 100, 0); g.move(1, 160, 100);
      return g.poll(200)[0]!.x;
    };
    expect(power(2)).toBeGreaterThan(power(1) * 1.8);
  });
  it('higher swipe sensitivity accepts a shorter swipe', () => {
    const swipe = (sens: number) => {
      const g = new Gestures(); g.swipeSensitivity = sens;
      g.down(1, 100, 100, 0); g.up(1, 100, 84, 80);
      return g.poll(80).length;
    };
    expect([swipe(1), swipe(2)]).toEqual([0, 1]);
  });
});
