import type { PlayState } from './play.ts';
import { GOAL, PITCH, TUNE } from './tuning.ts';

/** Hard enough to beat the keeper, and long enough never to be read as a pass. */
const POWER = 0.85;
/** How far inside the post to aim. */
const INSIDE = 1.6;

/** The kick for one-button shooting: at the corner further from the keeper. Null when no shot is on. */
export function shotAim(s: PlayState): { x: number; y: number } | null {
  const b = s.ball;
  if (s.outcome || b.owner < 0 || (s.restart && s.restart !== 'free') || PITCH.length - b.x >= TUNE.shotDistance) return null;
  const keeperY = s.players.find((p) => p.role === 'keeper')?.y ?? PITCH.width / 2;
  const y = keeperY > PITCH.width / 2 ? GOAL.top + INSIDE : GOAL.bottom - INSIDE;
  const dx = PITCH.length - b.x, dy = y - b.y, l = Math.sqrt(dx * dx + dy * dy);
  // Nearly level with the goal line there is no angle: the ball would only go across.
  if (dx / l <= 0.25) return null;
  return { x: (dx / l) * POWER, y: (dy / l) * POWER };
}
