import './style.css';
import {
  benchEleven, bestLineup, createBench, joinedTo, matchMinute, realSquad, rivalEnergy, shapeOf, tired, type Bench, setPieceOf, bicycleChance, careerMatch, clubEleven, clubReward, MOVES, ownedKeys, recordClub, specialReady, clockText, cupMatch, isKnockout, matchReward, matchWinner, myEleven, periodName, recordCareer, recordResult, roundName, shortName, shotAim, teamEleven, TEAMS, type Card, type Eleven, type Look, type Match, type SetPiece,
} from '@pixel-pitch/sim';
import { byId as $ } from './dom.ts';
import { Game, type Drill, type PlayOptions } from './game.ts';
import { Gestures } from './input.ts';
import { matchKits } from './kits.ts';
import { showGround } from './arena.ts';
import { cheer, readyCheer } from './cheer.ts';
import { showReplay } from './replay.ts';
import { deal, loadDeck, saveDeck } from './celebrations.ts';
import { groundOf } from './stadiums.ts';
import { Backdrop } from './backdrop.ts';
import { logo } from './logo.ts';
import { Renderer } from './render.ts';
import { lookOf, save } from './save.ts';
import { bindScreens } from './screens.ts';
import { ctx, homeOf, teamOf } from './mode.ts';
import { openSubs } from './board.ts';
import type { Playing } from './home.ts';
import { versus } from './versus.ts';
import { OWN, sideOf } from './sides.ts';
import { bindSettings, loadSettings } from './settings.ts';

const canvas = $<HTMLCanvasElement>('pitch');
const banner = $('banner'), title = $('title'), detail = $('detail'), next = $<HTMLButtonElement>('next'), skip = $<HTMLButtonElement>('skip');

const seedParam = Number(new URLSearchParams(location.search).get('seed'));
const seed = Number.isSafeInteger(seedParam) && seedParam > 0 ? seedParam : crypto.getRandomValues(new Uint32Array(1))[0]!;
const settings = loadSettings();
const options = (): PlayOptions => ({ assist: settings.magnet, aimSpeed: settings.aimSpeed, keeper: settings.keeper, offside: settings.offside });
const limit = (n: number) => Math.min(10, Math.max(1, Math.round(n)));
/** The keeper setting is for an average team; stronger teams have better ones. */
const keeperOf = (id: number) => limit(settings.keeper + (sideOf(id).keeper - 5) * 0.6);
const game = new Game(seed, options());
const view = new Renderer(canvas, $<HTMLCanvasElement>('labels'));
const gestures = new Gestures();
const backdrop = new Backdrop($<HTMLCanvasElement>('backdrop'));
function applySettings() {
  gestures.aimSensitivity = settings.aim;
  gestures.swipeSensitivity = settings.swipe;
  view.showCircles = settings.circles;
  game.setOptions(options(), game.info ? keeperOf(game.info.teams[1]) : undefined);
}
applySettings();

// ---- Matches ----
let playing: Playing | null = null;
/** Team sheets for this match; the second only when two people play. */
let benches: [Bench | null, Bench | null] = [null, null];
/** Goals by the player's own squad in this match. */
const goals = new Map<number, number>();
let counted: unknown = null;
/** Celebrations seen on this device, so the next one is always different. */
const deck = loadDeck();
/** The best finisher takes the penalties. */
const bestOf = (list: readonly Card[]) => list.reduce((a, b) => (b.rating > a.rating ? b : a));
/** Runs once when an attack ends: counts goals, then shows the celebration and the replay. */
function afterPlay() {
  if (game.play === counted || !game.match || game.mode !== 'result') return;
  counted = game.play;
  if (game.last?.type !== 'goal' || game.shootout) return;
  const mine = game.side === 0 || !!game.info!.two, team = game.info!.elevens[game.side].attackers, who = mine && game.scorer !== null ? (game.play.penalty ? bestOf(team) : team[game.scorer]) : undefined;
  if (who && game.side === 0) goals.set(who.id, (goals.get(who.id) ?? 0) + 1);
  const party = settings.cheers && who, again = settings.replays && game.tape.worth;
  if (!party && !again) return;
  const pick = party ? deal(deck, party) : null;
  if (pick) saveDeck(deck);
  const m = game.match, play = game.play, [us, them] = game.info!.teams.map((id) => sideOf(id).name);
  const still = () => game.play === play && document.body.dataset.screen === 'play';
  const over = () => { delete document.body.dataset.cheer; next.focus({ preventScroll: true }); };
  const film = () => { if (again && still()) replayNow(over); else over(); };
  document.body.dataset.cheer = '';
  // Let the net ripple for a moment first. The next step waits until it is all over.
  setTimeout(() => {
    if (!still()) { over(); return; }
    if (party) void cheer(who, team.filter((c) => c !== who), kits.players[game.side], `${us} ${m.score[0]}-${m.score[1]} ${them}`, pick!, film); else film();
  }, 450);
}
/** Shows the last attack again in 3D. */
function replayNow(done: () => void) {
  const [us, them] = game.info?.elevens ?? [game.trainer ?? practiceFoe, practiceFoe], front = game.side === 0 ? us : them, rear = game.side === 0 ? them : us;
  const kit = kits.players[game.side], other = kits.players[game.side ? 0 : 1];
  const cards = [...front.attackers.map((card) => ({ card, kit })), ...rear.defenders.map((card) => ({ card, kit: other }))];
  let field = 0;
  const people = game.play.players.map((p) => (p.role === 'keeper' ? { card: rear.goalie, kit: kits.keeper } : game.play.penalty ? { card: bestOf(front.attackers), kit } : cards[p.id] ?? cards[field++ % cards.length]!));
  const who = game.scorer !== null ? names()[game.scorer] : undefined;
  void showReplay(game.tape, people, [kit.shirt, other.shirt], who ? `${who} scores.` : LAST[game.last!.type]![0], done);
}
function openMatch(what: Playing) {
  if (playing === what && game.match) { go('play'); return; }
  const c = save.career, cup = save.cup;
  let me: number, them: number, label: string, mustWin: boolean, host: number, halfSeconds = settings.half, extraTime = true;
  if (what === 'career') {
    const m = c && careerMatch(c);
    if (!m) return;
    [me, them, label, mustWin, host] = [c.me, m.opponent, m.label, m.mustWin, m.home ? c.me : m.opponent];
  } else if (what === 'club') {
    if (!save.club) return;
    [me, them, label, mustWin, host] = [OWN, save.club.opponent, `Division ${save.club.division}, match ${save.club.played + 1}`, false, save.club.opponent];
  } else if (what === 'versus') {
    [me, them, label, mustWin, host] = [...versus.teams, `${versus.names[0]} against ${versus.names[1]}`, true, versus.teams[0]];
  } else {
    const m = cup && cupMatch(cup);
    if (!m) return;
    [me, them, label, mustWin, host] = [cup.me, m.a === cup.me ? m.b : m.a, `${cup.rules.name}, ${roundName(cup, m.round).toLowerCase()}`, isKnockout(cup, m.round), m.a];
    ({ halfSeconds, extraTime } = cup.rules);
  }
  const holder = what === 'club' ? save.club : what === 'career' ? c : null;
  const two = what === 'versus', own = what === 'club' ? save.club : !two && c && c.me === me ? c : null, squad = own?.squad ?? realSquad(me), shape = own ? shapeOf(own) : '4-3-3';
  const mine = createBench(squad, own?.lineup ?? bestLineup(squad), shape), other = realSquad(them), guest = two ? createBench(other, bestLineup(other), '4-3-3') : null;
  const theirs = teamEleven(them, holder ? ownedKeys(holder) : undefined, holder ? joinedTo(holder, them) : undefined);
  benches = [mine, guest];
  const boost = (e: Eleven): Eleven => ({ ...e, attack: limit(e.attack + settings.level), defense: limit(e.defense + settings.level), keeper: keeperOf(them),
    skills: { attack: e.skills!.attack.map((n) => limit(n + settings.level)), defense: e.skills!.defense.map((n) => limit(n + settings.level)) } });
  playing = what;
  goals.clear();
  if (settings.cheers) readyCheer();
  const first = benchEleven(mine, 0), second = guest ? benchEleven(guest, 0) : boost(theirs);
  game.startMatch(
    [first, second],
    { halfSeconds, mustWin, extraTime, equal: two }, {
      two, before: (m) => {
        const now = matchMinute(m), a = benchEleven(mine, now), b = guest ? benchEleven(guest, now) : tired(theirs, () => rivalEnergy(now));
        m.sides = [a, guest ? b : boost(b)]; if (game.info) game.info.elevens = [a, b];
      },
      label, teams: [me, them], ended: finishMatch, elevens: [first, guest ? benchEleven(guest, 0) : theirs],
      coins: (m) => (what === 'career' && c ? matchReward(c, them, m.score, m.pens.taken[0] > 0 ? m.pens.scored : null, settings.level) : what === 'club' && save.club ? clubReward(save.club, m.score, settings.level) : null),
    });
  view.snap();
  const ground = settings.stadiums ? groundOf(host) : undefined;
  if (ground) void showGround(ground, `${sideOf(me).name} against ${sideOf(them).name}`, () => go('play')); else go('play');
}
function finishMatch(m: Match) {
  if (playing === 'career' && save.career) for (const [id, n] of goals) { const p = save.career.squad.find((x) => x.id === id); if (p) p.goals += n; }
  const pens = m.pens.taken[0] > 0 ? m.pens.scored : null;
  const back = playing === 'cup' ? 'cup' : playing === 'versus' ? 'versus' : homeOf();
  if (playing === 'career' && save.career) recordCareer(save.career, m.score, pens, settings.level);
  if (playing === 'club' && save.club) {
    for (const [id, n] of goals) { const p = save.club.squad.find((x) => x.id === id); if (p) p.goals += n; }
    ctx.news = recordClub(save.club, m.score, settings.level);
  }
  if (playing === 'cup' && save.cup) recordResult(save.cup, m.score, pens);
  save.store();
  goals.clear();
  playing = null;
  game.leaveMatch();
  go(back);
}

// ---- What the message box says ----
const LAST: Record<string, [string, string]> = {
  goal: ['GOAL!', 'What a finish.'], saved: ['Saved', 'The keeper got there.'], intercepted: ['Intercepted', 'They read it.'],
  tackled: ['Tackled', 'You lost the ball.'], out: ['Out of play', 'Possession lost.'], offside: ['Offside', 'Your runner went too early.'],
  corner: ['Corner!', 'You keep the ball.'], throw: ['Throw-in', 'You keep the ball.'], foul: ['Foul!', 'They caught you late. Free kick to you.'], handball: ['Handball!', 'It hit an arm. Free kick to you.'],
};
const THEIRS: Record<string, [string, string]> = {
  goal: ['They scored', 'Time to answer.'], saved: ['Your keeper saves it!', 'Your ball.'], intercepted: ['Intercepted!', 'Your defense won it back.'],
  tackled: ['Great tackle!', 'Your defense won it back.'], out: ['Out of play', 'Your ball.'], offside: ['Offside', 'Your line held. Your ball.'],
  corner: ['Corner to them', ''], throw: ['Throw-in to them', ''], foul: ['Your player fouls', 'Free kick to them.'], handball: ['Handball by your player', 'Free kick to them.'],
};
const START: Record<Drill, [string, string]> = {
  open: ['Your attack', 'Pull back from the circle around your player and let go.'],
  corner: ['Corner', 'Pull back to send it into the box.'], throw: ['Throw-in', 'Pull back to throw it to a teammate.'],
  penalty: ['Penalty', 'Pull back, pick a corner, let go.'], free: ['Free kick', 'Close to goal, aim for a corner: the ball bends round the wall. Or pass to a teammate.'],
};
/** Who the practice opponents are: the same team whose kit they wear. */
const practiceFoe = teamEleven(19);
/** Names in pitch order: six attackers, six defenders, the keeper. */
function names(): string[] {
  const [us, them] = game.info?.elevens ?? [game.trainer, practiceFoe];
  const front = game.side === 0 ? us : them, rear = game.side === 0 ? them : us;
  if (!front) return [];
  const tag = (c: { name: string }) => shortName(c.name);
  const list = [...front.attackers.map(tag), ...(rear ? [...rear.defenders.map(tag), tag(rear.goalie)] : [])];
  if (game.play.penalty) list[0] = tag(bestOf(front.attackers));
  return list;
}
/** Who gets a bolt beside their name, in the same order as names(). */
function quick(): boolean[] {
  const [us, them] = game.info?.elevens ?? [game.trainer, practiceFoe];
  const front = game.side === 0 ? us : them, rear = game.side === 0 ? them : us;
  if (!front || game.play.penalty) return [];
  return [...front.attackers, ...(rear?.defenders ?? [])].map((c) => c.pace >= 9);
}
/** How everyone on the pitch looks, in the same order as names(). */
function people(): Look[] {
  const [us, them] = game.info?.elevens ?? [game.trainer, practiceFoe];
  const front = game.side === 0 ? us : them, rear = game.side === 0 ? them : us;
  if (!front || !rear) return [];
  const list = [...front.attackers, ...rear.defenders, rear.goalie].map(lookOf);
  if (game.play.penalty) list[0] = lookOf(bestOf(front.attackers));
  return list;
}
const TAKE: Record<SetPiece, string> = { corner: 'Take corner', throw: 'Take throw-in', free: 'Take free kick', penalty: 'Take penalty' };
interface Message { title: string; detail: string; next: string; skip?: string }
function message(): Message | null {
  const m = game.match;
  if (game.mode === 'paused') return { title: 'Paused', detail: '', next: 'Resume' };
  if (game.mode === 'live') return null;
  if (game.mode === 'ready') {
    const turn = game.info?.two ? versus.names[game.side] : null;
    if (game.watching) return { title: game.play.penalty ? 'Their penalty' : game.play.restart === 'free' ? 'Their free kick' : 'Their attack', detail: 'Watch your defense, or skip to the result.', next: 'Watch', skip: game.play.penalty ? 'Skip penalty' : 'Skip defense' };
    const [t, d] = START[game.play.restart ?? (game.play.penalty ? 'penalty' : 'open')];
    return { title: turn ? `${turn}: ${t === 'Your attack' ? 'your attack' : t.toLowerCase()}` : t, detail: d, next: game.play.restart ? TAKE[game.play.restart] : game.play.penalty ? TAKE.penalty : m ? 'Play' : 'Kick off' };
  }
  const [t, words] = (game.watching ? THEIRS : LAST)[game.last!.type]!, piece = setPieceOf(game.last!);
  const plain = piece === 'penalty' ? words.replace('Free kick', 'It was in the box: penalty') : words;
  const who = game.scorer !== null ? names()[game.play.penalty ? 0 : game.scorer] : undefined;
  const d = who ? `${who} scores!` : plain;
  if (!m) return { title: t, detail: d, next: piece ? TAKE[piece] : 'New attack' };
  const r = game.report!;
  if (m.over) {
    const w = matchWinner(m), [us, them] = game.info!.teams.map((id) => sideOf(id).name);
    const pay = game.info!.coins(m);
    const pens = m.pens.taken[0] ? ` (${m.pens.scored[0]}-${m.pens.scored[1]} on penalties)` : '';
    return { title: game.info!.two ? (w === null ? 'Draw' : `${versus.names[w]} wins!`) : w === 0 ? 'You win!' : w === 1 ? 'You lose' : 'Draw', detail: `Full time: ${us} ${m.score[0]}-${m.score[1]} ${them}${pens}.${pay ? ` You earn ${pay.coins} coins: ${pay.why.join(', ')}.` : ''}`, next: 'Continue' };
  }
  if (r.restart) return game.watching ? { title: t, detail: d, next: 'Watch', skip: m!.period === 5 ? 'Skip penalty' : 'Skip defense' } : { title: t, detail: d, next: TAKE[r.restart] };
  const note = r.ended === 1 ? ' Half time.' : r.ended === 2 ? (m.period === 5 ? ' Level: penalties next.' : ' Level: extra time next.') : r.ended === 4 ? ' Still level: penalties next.' : '';
  if (game.info!.two) return { title: t, detail: `${d}${note} ${versus.names[m.turn]}, you are up next.`, next: `${versus.names[m.turn]} to attack` };
  return m.turn === 1
    ? { title: t, detail: d + note, next: m.period === 5 ? 'Watch their penalty' : 'Watch defense', skip: m.period === 5 ? 'Skip penalty' : 'Skip defense' }
    : { title: t, detail: d + note, next: m.period === 5 ? 'Your penalty' : 'Your attack' };
}

let shown = '', board = '';
function hud() {
  const m = game.match;
  // Scoreboard: only touch the page when something on it changes.
  const line = m ? [m.score, m.pens.scored, clockText(m), m.period, game.side, ...game.info!.teams].join() : `${game.goals}/${game.attempts}/${game.drill}`;
  if (line !== board) {
    board = line;
    $('board').hidden = !m; $('drills').hidden = !!m;
    if (m) {
      game.info!.teams.forEach((id, i) => {
        const t = sideOf(id), el = $(i ? 'away' : 'home-side');
        el.querySelector('.code')!.textContent = t.short;
        el.querySelector('.code')!.setAttribute('title', t.name);
        el.querySelector<HTMLElement>('.swatch')!.style.background = kits.players[i]!.shirt;
        el.classList.toggle('ball', game.side === i && !m.over);
      });
      $('score').textContent = `${m.score[0]} - ${m.score[1]}`;
      $('score').setAttribute('aria-label', `${sideOf(game.info!.teams[0]).name} ${m.score[0]}, ${sideOf(game.info!.teams[1]).name} ${m.score[1]}`);
      $('clock').textContent = m.period === 5 ? `Pens ${m.pens.scored[0]}-${m.pens.scored[1]}` : clockText(m);
      $('period').textContent = m.over ? 'Full time' : periodName(m.period);
    } else $('tally').textContent = `${game.goals} / ${game.attempts}`;
  }
  $('watch').hidden = !(game.watching && game.mode === 'live');
  const who = game.info?.two ? (game.mode === 'result' && m ? m.turn : game.side) : 0, subs = $<HTMLButtonElement>('subs');
  subs.hidden = !m || m.over || !benches[who]; subs.disabled = m?.period === 5;
  const state = `${game.mode}|${game.play.tick === 0}|${game.side}|${game.attempts}|${game.last?.type}|${game.drill}|${m?.clock}|${m?.period}|${m?.pens.taken}`;
  if (state === shown) return;
  shown = state;
  const t = message();
  banner.hidden = !t;
  if (!t) return;
  title.textContent = t.title; detail.textContent = t.detail; next.textContent = t.next;
  skip.hidden = !t.skip;
  $('replay').hidden = game.mode !== 'result' || !game.tape.worth || game.shootout;
  // Keep the box clear when a set piece is about to be taken.
  banner.classList.toggle('aside', game.mode === 'ready' && game.play.restart !== null);
  banner.dataset.kind = game.mode === 'result' ? game.last!.type : 'info';
  if (document.body.dataset.screen === 'play') next.focus({ preventScroll: true });
}

const TOASTS: Record<string, string> = { ...{ post: 'Off the post!', parry: 'Parried!', bicycle: 'Bicycle kick!', whiff: 'Missed it!' }, ...Object.fromEntries(Object.values(MOVES).map((m) => [m.id, `${m.name}!`])) };
const toast = $('toast'), star = $<HTMLButtonElement>('special'), bike = $<HTMLButtonElement>('bike');
// On press rather than click: the moment is short.
star.addEventListener('pointerdown', (e) => { e.preventDefault(); gestures.special(); });
bike.addEventListener('pointerdown', (e) => { e.preventDefault(); gestures.bicycle(); });
let toastFor: object | null = null, toastUntil = 0;
/** Calls out a rebound while the ball is still live. */
function callout(now: number) {
  const e = game.play.event;
  if (e && e !== toastFor) { toast.textContent = TOASTS[e.kind]!; toastUntil = now + 1100; }
  toastFor = e;
  // The bicycle button appears only while it can be used.
  const chance = game.mode === 'live' && !game.watching ? bicycleChance(game.play) : null;
  const special = game.mode === 'live' && !game.watching ? specialReady(game.play) : null;
  star.hidden = !special;
  if (special) star.querySelector('span')!.textContent = MOVES[special.move].name;
  bike.hidden = !chance;
  bike.classList.toggle('perfect', !!chance?.perfect);
  toast.hidden = now > toastUntil || game.mode !== 'live';
}

// ---- Controls ----
let ignoreUntil = 0;
function advance() {
  if (performance.now() < ignoreUntil) return;
  const fresh = game.mode === 'result';
  game.advance();
  if (fresh) view.snap();
}
next.addEventListener('click', advance);
$('subs').addEventListener('click', () => {
  const m = game.match, who = game.info?.two ? (game.mode === 'result' ? m!.turn : game.side) : 0, bench = benches[who]; if (!m || !bench) return;
  const team = game.info!.teams[who], during = game.mode === 'live' || game.mode === 'paused';
  // Mid-attack the match waits, and the new player joins from the next attack.
  game.pause();
  openSubs(bench, matchMinute(m), playing === 'club' ? teamOf : () => team, () => {}, () => { if (!during) { game.renew(); view.snap(); } next.focus({ preventScroll: true }); }, during);
});
$('replay').addEventListener('click', () => { document.body.dataset.cheer = ''; replayNow(() => { delete document.body.dataset.cheer; $('replay').focus({ preventScroll: true }); }); });
skip.addEventListener('click', () => { game.skip(); view.snap(); });
$('watch-skip').addEventListener('click', () => { game.skip(); view.snap(); });
$('watch-speed').addEventListener('click', () => {
  game.speed = game.speed === 1 ? 2 : 1;
  $('watch-speed').textContent = `Speed ${game.speed}x`;
});
$('drill').addEventListener('change', (e) => { game.practice((e.target as HTMLSelectElement).value as Drill); view.snap(); });

canvas.addEventListener('pointerdown', (e) => {
  if (document.body.dataset.screen !== 'play' || game.watching) return;
  const player = view.grab(game.play, e.clientX, e.clientY);
  // Pulling back from the player also kicks off, so there is no button to press first.
  if (game.mode === 'ready' && player) advance();
  if (game.mode !== 'live') return;
  canvas.setPointerCapture(e.pointerId);
  gestures.down(e.pointerId, e.clientX, e.clientY, performance.now(), player);
});
canvas.addEventListener('pointermove', (e) => gestures.move(e.pointerId, e.clientX, e.clientY));
canvas.addEventListener('pointerup', (e) => gestures.up(e.pointerId, e.clientX, e.clientY, performance.now()));
canvas.addEventListener('pointercancel', () => gestures.cancel());

/** Up (-1) or down (1) while the key is held, so holding it keeps the player running that way. */
let held = 0;
const KEYS: Record<string, [number, number]> = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  KeyD: [1, 0], ArrowLeft: [-1, 0], KeyA: [-1, 0],
};
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat && game.mode === 'live' && !game.watching) { e.preventDefault(); gestures.special(); return; }
  if (e.code === 'KeyB' && !e.repeat && game.mode === 'live' && !game.watching) { e.preventDefault(); gestures.bicycle(); return; }
  if (e.code === 'ArrowRight' && game.mode === 'live' && !game.watching) {
    e.preventDefault();
    if (e.repeat) return;
    if (shotAim(game.play)) gestures.shoot();
    else if (game.play.ball.owner >= 0 && !game.play.restart) { toast.textContent = 'No shot from here!'; toastUntil = performance.now() + 900; }
    return;
  }
  const k = KEYS[e.code];
  if (k && k[0] === 0) held = k[1];
  if (!k || e.repeat || game.mode !== 'live' || game.watching) return;
  e.preventDefault();
  gestures.key(...k);
});
window.addEventListener('keyup', (e) => { const k = KEYS[e.code]; if (k && k[0] === 0 && k[1] === held) held = 0; });
const halt = () => { held = 0; gestures.cancel(); game.pause(); };
const dialog = $<HTMLDialogElement>('settings');
bindSettings(dialog, settings, applySettings);
const openSettings = () => { halt(); dialog.showModal(); };
$('open-settings').addEventListener('click', openSettings);
const go = bindScreens({
  play: openMatch, settings: openSettings, leave: halt,
  resumable: () => (game.match ? playing : null),
  drop: () => { playing = null; game.leaveMatch(); },
  practice: () => { playing = null; game.trainer = ctx.mode === 'club' && save.club ? clubEleven(save.club) : save.career ? myEleven(save.career) : null; game.practice(); view.snap(); go('play'); },
});
$('set-menu').addEventListener('click', () => { dialog.close(); go(playing === 'cup' ? 'cup' : homeOf()); });
$('logo').append(logo(44));
$('logo').addEventListener('click', () => go('home'));
document.addEventListener('visibilitychange', () => { if (document.hidden) halt(); });
window.addEventListener('blur', halt);
window.addEventListener('resize', () => { view.resize(); backdrop.resize(); });

// ---- Loop ----
let kits = matchKits(0, 19), kitsFor = '';
let prev = performance.now();
let wasLive = false;
function frame(now: number) {
  const onPitch = document.body.dataset.screen === 'play';
  if (!onPitch) {
    const t = ctx.mode === 'club' ? sideOf(OWN) : TEAMS[save.career?.me ?? 0]!;
    backdrop.setColors(t.shirt, t.shorts);
    backdrop.draw(now);
  }
  if (held && game.mode === 'live' && !game.watching && game.play.move === null) gestures.key(0, held);
  const actions = gestures.poll(now);
  if (onPitch) game.frame(Math.max(0, now - prev) / 1000, actions);
  prev = now;
  const live = game.mode === 'live';
  if (wasLive && !live) { gestures.cancel(); gestures.poll(now); ignoreUntil = now + 350; }
  wasLive = live;
  const teams = game.info?.teams ?? [ctx.mode === 'club' ? OWN : save.career?.me ?? 0, 19];
  if (kitsFor !== teams.join()) { kitsFor = teams.join(); kits = matchKits(teams[0]!, teams[1]!); }
  view.pull = gestures.pull();
  if (onPitch) view.draw(game.play, { attack: kits.players[game.side], defense: kits.players[game.side ? 0 : 1], keeper: kits.keeper, mirror: game.side === 1 && !game.info?.two, names: settings.names ? names() : [], quick: quick(), people: people() });
  afterPlay();
  hud();
  callout(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (import.meta.env.DEV) Object.assign(window, { __game: game, __view: view, __save: save });
