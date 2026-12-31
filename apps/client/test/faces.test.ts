import { describe, expect, it } from 'vitest';
import { realSquad, TEAMS } from '@pixel-pitch/sim';
import { BEARDS, faceOf, STYLES } from '../src/faces.ts';
import { HAIR, SKIN } from '../src/sprites.ts';

describe('faces', () => {
  it('everyone gets hair, skin, a style and a beard that can be drawn', () => {
    for (const t of TEAMS) for (const p of realSquad(t.id)) {
      const f = faceOf(p);
      expect([HAIR[f.hair], SKIN[f.skin - 1], STYLES[f.style], BEARDS[f.beard]].every(Boolean), `${t.name} ${p.name}`).toBe(true);
    }
  });
});
