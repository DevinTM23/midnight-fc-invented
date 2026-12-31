import { describe, expect, it } from 'vitest';
import { cleanName } from '../src/player.ts';

describe('player name', () => {
  it('trims, collapses spaces and limits length', () => {
    expect(cleanName('  Bella   T ')).toBe('Bella T');
    expect([...cleanName('x'.repeat(50))]).toHaveLength(16);
  });
  it('removes control and direction-changing characters', () =>
    expect(cleanName('A\u0000b\u202Ec\n')).toBe('Abc'));
  it('keeps accents and does not split emoji', () => {
    expect(cleanName('Zoë')).toBe('Zoë');
    expect(cleanName('⚽'.repeat(20))).toBe('⚽'.repeat(16));
  });
  it('is empty for blanks', () => expect(cleanName('   ')).toBe(''));
});
