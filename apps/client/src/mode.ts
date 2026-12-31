import type { Holder, SeasonEnd } from '@pixel-pitch/sim';
import { save } from './save.ts';
import { OWN } from './sides.ts';

/** Which team the squad screens are about: the season team or the pack club. */
export const ctx: { mode: 'career' | 'club'; news: SeasonEnd } = { mode: 'career', news: null };
export const holder = (): Holder | null => (ctx.mode === 'club' ? save.club : save.career);
export const homeOf = () => (ctx.mode === 'club' ? 'club-home' : 'home');
/** The real team a card of yours belongs to, for its colors. */
export const teamOf = (id: number): number => (ctx.mode === 'club' ? save.club?.from[id] ?? OWN : save.career?.me ?? 0);
