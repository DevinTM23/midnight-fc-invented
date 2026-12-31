/** Every number that shapes how the game feels. Metres, seconds, metres per second. */
export const TICK = 1 / 60;
export const PITCH = { length: 105, width: 68 } as const;
/** Wider than a real goal (11 m, not 7.3), so there is something to aim at. */
export const GOAL = { top: 28.5, bottom: 39.5 } as const;
export const GRAVITY = 9.8;

export const TUNE = {
  aimTimeScale: 0.2,
  minKick: 0.03,

  dribble: 4.2,
  dribblePerRating: 0.12,
  dodgeSpeed: 9,
  dodgeTime: 0.32,
  sprintSpeed: 8.6,
  sprintTime: 0.6,
  stallTime: 0.45,
  dodgeCooldown: 1.1,

  /** Added per point of pace above or below 5, in metres per second: running, dribbling and sprinting. */
  pace: 0.24,
  paceDribble: 0.19,
  paceSprint: 0.34,
  runSpeed: 6.1,
  defenderSpeed: 4.4,
  defenderPerRating: 0.16,
  tackleReach: 1.1,
  tackleRate: 0.6,
  tacklePerRating: 0.13,
  /** Seconds a receiver has to settle before anyone can tackle them. */
  firstTouch: 0.45,
  missedTackleStun: 1.1,
  pressureFrom: 16,
  hardStop: 30,

  /** The largest pass ring allowed, in metres. Bigger ones make passing too easy. */
  assistMax: 3.5,
  assistTurn: 9,
  assistMinSpeed: 7,

  passMin: 3,
  passRange: 39,
  passSpeed: 8,
  passSpeedRange: 20,
  controlReach: 1.45,
  interceptReach: 0.78,

  // Bicycle kick: how close to goal, how long a pass, and how early you may press (seconds before it arrives).
  bikeDistance: 22,
  bikePass: 11,
  bikeWindow: 0.42,
  bikePerfect: 0.2,
  bikeSlow: 0.4,
  bikeSpeed: 31,
  bikeDown: 1.3,

  // Signature moves
  burstSpeed: 11.5,
  burstTime: 0.85,
  glideTime: 1.5,
  curlerDistance: 28,
  rocketDistance: 38,
  curl: 9,
  readerBonus: 0.22,
  wallReach: 1.2,
  /** How much of the keeper's reach a special shot takes away, and how long it fools them. */
  rocketSting: 1.3,
  curlerSting: 1.35,
  curlerFool: 0.16,

  shotDistance: 34,
  shotSpeed: 19,
  shotSpeedRange: 13,
  blockChance: 0.18,

  // Goalkeeper: base plus an amount per point of ability (1 to 10).
  keeperSpeed: 3.6,
  keeperSpeedPer: 0.22,
  keeperReach: 1.75,
  keeperReachPer: 0.06,
  keeperSlide: 4.3,
  keeperSlidePer: 0.3,
  keeperReaction: 0.25,
  keeperReactionPer: 0.015,
  keeperSave: 0.7,
  keeperSavePer: 0.05,
  keeperCatch: 0.3,
  keeperCatchPer: 0.05,
  parryStun: 0.9,
  /** Chances that a stopped ball goes behind for a corner, or into touch near the sideline. */
  tipBehind: 0.3,
  blockBehind: 0.4,
  touchChance: 0.55,
  touchZone: 17,
  throwRange: 18,
  offsideMargin: 0.4,
  /** Fouls: chance that a tackle catches the player instead of the ball, or that a beaten defender trips them. */
  foulChance: 0.24,
  tripChance: 0.1,
  /** Chances that a block or interception comes off an arm. */
  handballShot: 0.14,
  handballPass: 0.03,
  /** Free kicks: how far away the wall stands, and how strongly a shot swerves round it. */
  wallDistance: 9.15,
  freeBend: 12,
  freeSting: 0.55,
  /** How far the keeper comes out to narrow the angle, and when they rush the ball carrier. */
  keeperOut: 3.5,
  keeperRush: 6.5,

  // Goal frame. The solid part matches what is drawn: half the ball plus half the post, either side of the goal's edge.
  postOuter: 0.65,
  postInner: 0.5,
  postBounce: 0.72,
  /** Chance that a ball off the inside of the post goes in, and how long the keeper is wrong-footed when it stays out. */
  postIn: 0.35,
  postStun: 0.5,

  interceptBase: 0.07,
  interceptPerRating: 0.04,
  interceptPerAttack: 0.012,
} as const;
