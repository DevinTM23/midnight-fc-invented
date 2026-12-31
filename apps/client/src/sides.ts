import { TEAMS, type Team } from '@pixel-pitch/sim';
import { save } from './save.ts';

/** Stands for the player's own pack club wherever a team id is expected. */
export const OWN = -1;
export function sideOf(id: number): Pick<Team, 'name' | 'short' | 'shirt' | 'shorts' | 'keeper'> {
  if (id !== OWN) return TEAMS[id]!;
  const name = save.club?.name ?? 'My club';
  return { name, short: (name.replace(/[^\p{L}\p{N}]/gu, '').slice(0, 3) || 'FC').toUpperCase(), shirt: '#ffd23f', shorts: '#1b2a6b', keeper: 5 };
}
