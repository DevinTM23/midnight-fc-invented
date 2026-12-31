import * as THREE from 'three';
import { arm, arms, figure, legs, mix, relax, scrap, settle, side, smooth, sprint, type Dress, type Figure } from './athlete.ts';
import { isShow, type Party, type Show, type TeamParty } from './celebrations.ts';
import { runShow } from './showpieces.ts';
export { SHOW_SECONDS } from './showpieces.ts';

/** Seconds from the scorer setting off to the end. */
export const PARTY_SECONDS = 4.6;
const RUN = 0.8;
const rnd = (i: number) => { const s = Math.sin(i * 57.3 + 4.7) * 43758.5453; return s - Math.floor(s); };

/** Moves the first team-mates to arrive join in with; for the rest they applaud and point. */
const COPY: ReadonlySet<Party> = new Set<Party>(['dance', 'robot', 'griddy', 'floss', 'guitar', 'swagger', 'salute', 'archer', 'cradle', 'pushups', 'worm', 'swim', 'folded', 'shiver', 'heart']);
/** The celebration itself. `t` counts from when the run ends. */
function perform(f: Figure, kind: Party, t: number) {
  const k = smooth(t / 0.3), sway = Math.sin(t * 9);
  switch (kind) {
    case 'folded': arms(f, 0.62, 0.05, 1.5, 1.35, k); f.body.rotation.z = 0.06 * k; f.head.rotation.z = 0.12 * k; break;
    case 'meditate': f.hips.forEach((h, i) => { h.rotation.set(-side(i) * 0.95 * k, 0, 1.45 * k); h.rotateY(-side(i) * 1.95 * k); }); f.knees.forEach((n) => { n.rotation.z = -2.25 * k; }); f.ankles.forEach((n) => { n.rotation.z = -0.5 * k; }); arms(f, 0.5, 0.55, 0.55, 0, k); f.head.rotation.z = -0.1 * k; f.chest.rotation.z = Math.sin(t * 2.4) * 0.025; break;
    case 'wide': arms(f, 0.05, 1.5, 0.05, 0, k); f.body.rotation.z = 0.1 * k; f.head.rotation.z = 0.16 * k; break;
    case 'shiver': arms(f, 0.5, 0.05, 1.55, 1.5 + Math.sin(t * 26) * 0.22, k); f.body.rotation.x = Math.sin(t * 34) * 0.03; f.body.position.y = -0.03 * k; f.knees.forEach((n) => { n.rotation.z = -0.2 * k; }); f.hips.forEach((h) => { h.rotation.z = 0.12 * k; }); break;
    case 'sky': arms(f, 2.75, 0.12, 0.05, 0, k); f.head.rotation.z = 0.5 * k; break;
    case 'camera': arms(f, 1.35, 0.12, 1.55, 0.35, k); if (Math.sin(t * 7) > 0.85) f.elbows[0]!.rotation.z += 0.25; break;
    case 'mask': arms(f, 1.3, 0.3, 2.0, 0.85, k); break;
    case 'fists': arms(f, 0.85, 0.02, 1.15, 0.95, k); f.head.rotation.z = 0.08 * k; break;
    case 'sign': arms(f, 1.05, 0.02, 1.5, 0.75, k); f.body.rotation.x = 0.08 * k; break;
    case 'temple': f.shoulders[0]!.rotation.set(2.05 * k, 0, 0.25 * k); f.elbows[0]!.rotation.set(2.2 * k, 0, 0.1 * k); arm(f, 1, 0, 0.12, 0.1, 0, k); f.head.rotation.z = 0.06 * k; break;
    case 'heart': [0, 1].forEach((i) => { f.shoulders[i]!.rotation.set(-side(i) * 2.65 * k, 0, 0.2 * k); f.elbows[i]!.rotation.set(-side(i) * 1.35 * k, 0, 0.1 * k); f.hands[i]!.rotation.x = side(i) * 0.9 * k; }); f.body.rotation.x = sway * 0.08 * k; break;
    case 'siu': { const jump = Math.min(1, t / 0.7), up = Math.sin(jump * Math.PI); f.body.position.y = up * 0.85; f.body.rotation.y = (1 - jump) * Math.PI; if (jump < 1) arms(f, 2.4, 0.4, 0.2, 0, smooth(t / 0.2)); else { const l = smooth((t - 0.7) / 0.15); arms(f, -0.35, 0.75, 0.05, 0, l); f.hips.forEach((h, i) => { h.rotation.x = -side(i) * 0.42 * l; }); f.head.rotation.z = 0.22 * l; f.body.position.y = -0.06 * l; } break; }
    case 'dance': f.body.position.y = Math.abs(sway) * 0.07; f.body.rotation.x = sway * 0.16 * k; f.body.rotation.y = Math.sin(t * 4.5) * 0.35 * k; [0, 1].forEach((i) => { const b = Math.sin(t * 9 + i * Math.PI); arm(f, i, 1.15 + b * 0.5, 0.35, 1.25, 0.3, k); f.hips[i]!.rotation.z = Math.max(0, b) * 0.55 * k; f.knees[i]!.rotation.z = -Math.max(0, b) * 0.9 * k; }); break;
    case 'slide': { const d = smooth(t / 0.22); f.body.position.y = -0.36 * d; f.body.rotation.z = mix(0, 0.22, d); f.hips.forEach((h, i) => h.rotation.set(-side(i) * 0.22 * d, 0, 0.3 * d)); f.knees.forEach((n) => { n.rotation.z = -1.85 * d; }); arms(f, 0.15, 2.15, 0.1, 0, d); break; }
    case 'flip': { const u = Math.min(1, t / 0.95), turn = smooth(u) * Math.PI * 2, tuck = Math.sin(u * Math.PI); if (u < 1) { f.body.position.y = tuck * 0.75; f.body.rotation.z = turn; f.body.position.x = Math.sin(turn) * 0.9 - u * 0.4; [0, 1].forEach((q) => legs(f, q, 1.7 * tuck, 2.0 * tuck)); arms(f, 2.7 - tuck * 1.6, 0.2, 0.3 + tuck * 0.5, 0, 1); f.chest.rotation.z = -0.35 * tuck; } else { const l = smooth((t - 0.95) / 0.25), dip = 1 - smooth((t - 1.0) / 0.35); f.body.position.x = -0.4; [0, 1].forEach((q) => legs(f, q, 0.55 * dip, 1.0 * dip, 0.12)); f.body.rotation.z = -0.15 * dip; arms(f, 0.3, 2.3, 0.1, 0, l); } break; }
    case 'plane': arms(f, 0, 1.55, 0, 0, k); f.body.rotation.x = Math.sin(t * 3.4) * 0.38 * k; [1, -1].forEach((s, i) => { const w = Math.sin(t * 13) * s; f.hips[i]!.rotation.z = w * 0.7; f.knees[i]!.rotation.z = -Math.max(0, Math.cos(t * 13) * s) * 1.1; }); break;
    case 'jump': { const hop = Math.abs(Math.sin(t * 5)); f.body.position.y = hop * 0.55; arm(f, 0, 2.7, 0.1, 0.35 - hop * 0.3, 0, k); arm(f, 1, 0.5, 0.3, 1.6, 0.2, k); f.knees.forEach((n) => { n.rotation.z = -hop * 1.0; }); f.hips.forEach((h) => { h.rotation.z = hop * 0.3; }); break; }
    // ---- Gestures ----
    case 'shush': arm(f, 0, 1.18, 0.02, 2.1, 0.62, k); arm(f, 1, -0.1, 0.35, 0.5, 0, k); f.chest.rotation.y = 0.14 * k; f.head.rotation.set(0, Math.sin(t * 1.8) * 0.5 * k, 0.05); walk(f, t, 0.35 * k); break;
    case 'ears': [0, 1].forEach((i) => { f.shoulders[i]!.rotation.set(-side(i) * 1.95 * k, 0, 0.2 * k); f.elbows[i]!.rotation.set(-side(i) * 1.8 * k, 0, 0.1 * k); }); f.chest.rotation.set(Math.sin(t * 2.6) * 0.12 * k, Math.sin(t * 1.3) * 0.35 * k, -0.18 * k); f.head.rotation.y = Math.sin(t * 1.3) * 0.5 * k; walk(f, t, 0.3 * k); break;
    case 'salute': f.shoulders[0]!.rotation.set(2.05 * k, 0, 0.35 * k); f.elbows[0]!.rotation.set(2.25 * k, 0, 0.1 * k); arm(f, 1, 0, 0.06, 0.06, 0, k); f.chest.rotation.z = 0.06 * k; f.head.rotation.z = 0.08 * k; break;
    case 'archer': { const pull = smooth((t - 0.4) / 0.9), loose = smooth((t - 1.8) / 0.08); f.shoulders[1]!.rotation.set(-1.62 * k, 0, 0.1); f.shoulders[0]!.rotation.set(mix(0.1, 1.5, pull) * k, 0, mix(1.35, 0.25, pull) * k); f.elbows[0]!.rotation.set(mix(0.2, 2.75 - loose * 1.3, pull) * k, 0, mix(0.35, 0.15, pull) * k); if (pull < 0.5) f.elbows[0]!.rotation.y = -1.0 * k * (1 - pull * 2); f.chest.rotation.set(0.3 * k, -0.1 * k, 0); f.head.rotation.set(0, -0.95 * k, 0.1); legs(f, 0, 0.05, 0.12, 0.3 * k); legs(f, 1, 0.1, 0.35 * k, 0.3 * k); break; }
    case 'cradle': { const rock = Math.sin(t * 3.6); arm(f, 0, 0.72, 0.1, 1.45, 1.1, k); arm(f, 1, 0.62, 0.1, 1.35, 1.0, k); f.shoulders.forEach((q, i) => { q.rotation.x += rock * 0.16 * side(i) * side(i); }); f.chest.rotation.set(rock * 0.2 * k, rock * 0.28 * k, -0.1 * k); f.head.rotation.z = -0.32 * k; legs(f, 0, 0.06 + rock * 0.12, 0.16 + rock * 0.1); legs(f, 1, 0.06 - rock * 0.12, 0.16 - rock * 0.1); break; }
    case 'phone': f.shoulders[0]!.rotation.set(1.85 * k, 0, 0.3 * k); f.elbows[0]!.rotation.set(2.2 * k, 0, 0.1 * k); arm(f, 1, 0.45 + Math.sin(t * 5) * 0.18, 0.5, 1.1 + Math.sin(t * 5 + 1) * 0.3, -0.2, k); f.head.rotation.set(-0.24 * k, Math.sin(t * 2) * 0.2, 0.05); walk(f, t, 0.4 * k); break;
    case 'selfie': arm(f, 0, 1.95, 0.35, 0.1, 0, k); arm(f, 1, 0.55, 0.75, 2.1, -0.2, k); f.chest.rotation.set(0.16 * k, -0.22 * k, 0.12 * k); f.head.rotation.set(Math.sin(t * 2.4) * 0.16, -0.1, 0.16 * k); legs(f, 1, 0.12 * k, 0.35 * k, 0.1); break;
    case 'golf': { const back = smooth((t - 0.45) / 0.65), hit = smooth((t - 1.2) / 0.22), turn = mix(mix(0, -1.05, back), 1.25, hit), high = mix(mix(0.55, 1.5, back), 1.85, hit); f.body.rotation.set(0, 0, -0.2 * k * (1 - hit)); f.chest.rotation.set(0, turn * k, -0.35 * (1 - hit) * k); arm(f, 0, high, -0.18, 0.12 + hit * 0.9, 0.2, k); arm(f, 1, high, -0.18, 0.12 + hit * 0.9, 0.2, k); legs(f, 0, 0.18 * k, 0.32 * k, 0.2); legs(f, 1, 0.18 * k, 0.32 * k * (1 - hit), 0.2); f.head.rotation.set(0, -turn * (hit > 0.5 ? 0.25 : 0.9), hit * 0.35 - 0.1); break; }
    case 'crest': { const pull = Math.abs(Math.sin(t * 2.6)); arm(f, 0, 0.72 + pull * 0.2, 0.05, 1.95, 1.05, k); arm(f, 1, 1.5, 0.75, 0.25, 0, k); f.head.rotation.set(0, 0, -0.32 * pull * k); f.chest.rotation.y = 0.2 * k; walk(f, t, 0.35 * k); break; }
    case 'thump': { const b = Math.max(0, Math.sin(t * 8)); arm(f, 0, 0.75 + b * 0.35, 0.3, 2.0 - b * 0.4, 1.0, k); arm(f, 1, 0.2, 0.7, 1.25, 0.1, k); f.chest.rotation.z = (0.14 - b * 0.06) * k; f.head.rotation.z = 0.2 * k; walk(f, t, 0.3 * k); break; }
    case 'calma': { const press = Math.sin(t * 5.2); arms(f, 0.95 + press * 0.16, 0.24, 0.5 - press * 0.12, 0, k); f.hands.forEach((h) => { h.rotation.z = 1.25 * k; }); f.head.rotation.set(0, Math.sin(t * 1.7) * 0.25, -0.05); legs(f, 0, 0.05, 0.12 + press * 0.05, 0.1); legs(f, 1, 0.05, 0.12 + press * 0.05, 0.1); break; }
    case 'sleep': f.shoulders[0]!.rotation.set(0.5 * k, 0, 1.25 * k); f.elbows[0]!.rotation.set(1.3 * k, 0.5 * k, 1.9 * k); f.shoulders[1]!.rotation.set(0.35 * k, 0, 1.2 * k); f.elbows[1]!.rotation.set(0.9 * k, 0.9 * k, 1.9 * k); f.head.rotation.set(-0.52 * k, 0, -0.05); f.chest.rotation.x = (-0.1 + Math.sin(t * 2) * 0.04) * k; break;
    case 'point': f.body.rotation.y = Math.PI * smooth(t / 0.45) * (1 - smooth((t - 2.6) / 0.45)); [0, 1].forEach((i) => { f.shoulders[i]!.rotation.set(-side(i) * 1.15 * k, 0, 0.35 * k); f.elbows[i]!.rotation.set(-side(i) * 2.3 * k, 0, -0.45 * k); }); f.shoulders.forEach((q) => { q.rotation.z += Math.sin(t * 9) * 0.07; }); f.head.rotation.y = 0.6 * k; break;
    case 'darts': { const c = (t % 1.05) / 1.05, back = smooth(c / 0.5), go = smooth((c - 0.55) / 0.12); f.body.rotation.y = 0.4 * k; arm(f, 0, 1.5, 0.05, mix(mix(1.2, 2.3, back), 0.25, go), 0.1, k); arm(f, 1, -0.05, 0.25, 0.35, 0, k); f.chest.rotation.z = -0.08 * go; f.head.rotation.y = -0.3 * k; legs(f, 0, 0.25 * k, 0.12 * k); legs(f, 1, -0.22 * k, 0.12 * k); break; }
    case 'kneel': { const d = smooth(t / 0.55), bow = smooth((t - 0.75) / 0.55) * (1 - smooth((t - 2.35) / 0.6)); f.body.rotation.z = -0.15 * d; [0, 1].forEach((i) => legs(f, i, mix(0.18, 1.75, bow) * d, mix(1.72, 2.45, bow) * d, 0.08)); f.body.rotation.z = mix(-0.1, -1.28, bow) * d; f.chest.rotation.z = -0.28 * bow; arms(f, mix(0.5, 2.6, bow), 0.16, mix(1.5, 0.75, bow), 0.1, d); f.head.rotation.z = -0.2 * bow; break; }
    // ---- Dances and acrobatics ----
    case 'robot': { const s = Math.floor(t * 3.4), q = (i: number) => [0, 1.5, 0.6, 1.5][(s + i) % 4]!; arm(f, 0, 0.75 * (s % 2), 0.32, q(0), 0.1, k); arm(f, 1, 0.75 * ((s + 1) % 2), 0.32, q(2), 0.1, k); f.body.rotation.y = [0, 0.45, 0, -0.45][s % 4]!; f.chest.rotation.set([0.12, -0.12][s % 2]!, 0, -0.06); f.head.rotation.y = [0.5, 0, -0.5, 0][s % 4]!; legs(f, s % 2, 0.3, 0.6); break; }
    case 'griddy': { const p = t * 8.4, h = Math.sin(p); f.body.position.y = Math.abs(h) * 0.05; f.body.rotation.z = -0.1; f.chest.rotation.set(h * 0.1, h * 0.12, -0.1); [0, 1].forEach((i) => { const w = Math.sin(p + i * Math.PI); legs(f, i, Math.max(0, w) * 0.75, Math.max(0, w) * 0.45 + 0.12); f.ankles[i]!.rotation.z = Math.max(0, w) * 0.5; arm(f, i, 0.25 + Math.sin(p * 0.5) * 1.0, 0.18, 0.75, 0.05, k); }); f.head.rotation.x = h * 0.14; break; }
    case 'floss': { const s = Math.sin(t * 9), c = Math.cos(t * 4.5) > 0 ? 1 : -1; f.chest.rotation.x = s * 0.16; f.body.rotation.x = -s * 0.1; [0, 1].forEach((i) => { f.shoulders[i]!.rotation.set(s * 0.72, 0, 0.32 * c * (i ? 1 : -1)); f.elbows[i]!.rotation.set(0, 0, 0.05); }); legs(f, 0, 0.1, 0.2 + s * 0.1, 0.1); legs(f, 1, 0.1, 0.2 - s * 0.1, 0.1); break; }
    case 'guitar': { const strum = Math.sin(t * 15); f.body.rotation.y = -0.3 * k; arm(f, 0, 0.45 + strum * 0.16, 0.16, 1.45, 0.75, k); arm(f, 1, 0.95, 0.85, 0.95, 0.1, k); f.chest.rotation.set(0.14 * k, 0, 0.2 * k); f.head.rotation.z = 0.2 + Math.sin(t * 7.5) * 0.28; legs(f, 0, -0.35 * k, 0.75 * k, 0.12); legs(f, 1, 0.6 * k, 0.72 * k, 0.12); f.body.position.y = Math.max(0, Math.sin(t * 7.5)) * 0.05; break; }
    case 'swagger': { const p = t * 6; walk(f, t, 0.9); [0, 1].forEach((i) => { const b = Math.sin(p + i * Math.PI); f.shoulders[i]!.rotation.set(-side(i) * (0.55 + b * 0.35) * k, 0, b * 0.35); f.elbows[i]!.rotation.set(0, 0, 0.95 * k); }); f.chest.rotation.set(Math.sin(p) * 0.17, Math.sin(p) * 0.22, 0.12 * k); f.head.rotation.z = 0.12; break; }
    case 'spin': { const u = Math.min(1, t / 1.25), whirl = u < 1 ? 1 : 0; f.body.rotation.y = smooth(u) * Math.PI * 6; if (whirl) { arms(f, 0.75, 0.05, 1.6, 0.9, k); legs(f, 0, 0.45, 1.25); } else { const l = smooth((t - 1.25) / 0.25); arm(f, 0, 2.75 * l, 0.1, 0.05, 0, 1); arm(f, 1, 0.05, 1.1 * l, 0.25, 0, 1); legs(f, 0, 0.45 * l, 0.5 * l, 0.1); legs(f, 1, -0.3 * l, 0.1 * l, 0.1); f.head.rotation.z = 0.3 * l; } break; }
    case 'cartwheel': { f.press = t < 1; const u = Math.min(1, t / 1.0); if (u < 1) { f.body.rotation.y = -Math.PI / 2 * smooth(u / 0.15) * (1 - smooth((u - 0.85) / 0.15)); f.body.rotation.order = 'YXZ'; f.body.rotation.x = smooth(u) * Math.PI * 2; [0, 1].forEach((i) => { f.shoulders[i]!.rotation.set(-side(i) * 2.75, 0, 0); f.elbows[i]!.rotation.set(0, 0, 0.05); legs(f, i, 0, 0.05, 0.75 * Math.sin(u * Math.PI)); }); } else { f.body.rotation.order = 'XYZ'; arms(f, 0.3, 2.2, 0.1, 0, smooth((t - 1) / 0.25)); f.head.rotation.z = 0.2; } break; }
    case 'roll': { const u = Math.min(1, t / 0.95), curl = Math.sin(u * Math.PI); if (u < 1) { f.body.rotation.z = -smooth(u) * Math.PI * 2; f.body.position.x = u * 0.9 - Math.sin(smooth(u) * Math.PI * 2) * 0.55; [0, 1].forEach((i) => legs(f, i, 2.0 * curl, 2.2 * curl)); f.chest.rotation.z = -0.7 * curl; f.head.rotation.z = -0.6 * curl; arms(f, 1.5 * curl, 0.15, 0.9 * curl, 0.2, 1); } else { f.body.position.x = 0.9; const l = smooth((t - 0.95) / 0.3); arm(f, 0, 2.7 * l, 0.15, 0.6 - Math.abs(Math.sin(t * 6)) * 0.5, 0, 1); arm(f, 1, 0.3, 0.4, 1.4 * l, 0.2, 1); } break; }
    case 'dive': { const d = smooth(t / 0.38); f.body.rotation.z = -1.5 * d; f.body.position.y = Math.sin(Math.min(1, t / 0.38) * Math.PI) * 0.22; arms(f, 2.75 * d, 0.32, 0.05, 0, 1); f.chest.rotation.z = 0.3 * d; f.head.rotation.z = 0.55 * d; [0, 1].forEach((i) => { f.hips[i]!.rotation.set(-side(i) * 0.14, 0, -0.22 * d); f.knees[i]!.rotation.z = (-0.35 - Math.sin(t * 7 + i * 3) * 0.3) * d; f.ankles[i]!.rotation.z = -1.1 * d; }); break; }
    case 'swim': { const d = smooth(t / 0.45), p = t * 6; f.body.rotation.z = -1.5 * d; f.chest.rotation.set(Math.sin(p) * 0.18 * d, 0, 0.22 * d); f.head.rotation.z = 0.5 * d; [0, 1].forEach((i) => { const a = p + i * Math.PI; arm(f, i, 1.9 + Math.cos(a) * 1.0, 0.45 + Math.max(0, Math.sin(a)) * 0.5, 0.35, 0, d); f.hips[i]!.rotation.z = (-0.12 + Math.sin(p * 1.6 + i * 3.1) * 0.2) * d; f.knees[i]!.rotation.z = -0.25 * d; f.ankles[i]!.rotation.z = -1.1 * d; }); break; }
    case 'pushups': { f.press = true; const d = smooth(t / 0.55), low = (1 - Math.cos(Math.max(0, t - 0.6) * 6.2)) / 2; f.body.rotation.z = mix(0, mix(-1.2, -1.44, low), d); arms(f, mix(1.38, 1.0, low) * d, mix(0.12, 0.6, low), mix(0.04, 1.35, low) * d, 0, 1); f.hands.forEach((h) => { h.rotation.z = 1.2 * d; }); f.head.rotation.z = 0.35 * d; f.ankles.forEach((a) => { a.rotation.z = 0.35 * d; }); break; }
    case 'worm': { const d = smooth(t / 0.4), w = Math.sin(t * 7.5), v = Math.sin(t * 7.5 - 1.7); f.body.rotation.z = -1.52 * d + w * 0.12 * d; f.chest.rotation.z = (0.18 + w * 0.42) * d; f.head.rotation.z = 0.35 * d; arms(f, (1.1 + w * 0.25) * d, 0.5, (1.1 - w * 0.4) * d, 0, 1); [0, 1].forEach((i) => { f.hips[i]!.rotation.z = (-0.1 + v * 0.38) * d; f.knees[i]!.rotation.z = (-0.45 + v * 0.4) * d; f.ankles[i]!.rotation.z = -0.9 * d; }); break; }
    case 'flagkick': { const u = (t - 0.35) / 0.32, swing = u < 0 ? smooth(t / 0.35) * -0.75 : u < 1 ? mix(-0.75, 1.55, smooth(u)) : mix(1.55, 0, smooth((u - 1) / 1.2)), after = smooth((t - 1.1) / 0.3); legs(f, 0, swing, swing < 0 ? 1.1 : 0.12, 0.05); legs(f, 1, 0.05, 0.22); f.chest.rotation.set(0, -swing * 0.3, 0.12 * Math.max(0, swing)); arm(f, 1, 0.6 + swing * 0.4, 0.8, 0.3, 0, k); arm(f, 0, -swing * 0.6, 0.7, 0.3, 0, k); if (after > 0) { arms(f, 0.35, 2.2 + Math.sin(t * 9) * 0.1, 0.35, 0, after); f.head.rotation.z = 0.3 * after; } break; }
  }
}
/** An easy walk on the spot, so standing gestures never look frozen. */
function walk(f: Figure, t: number, much: number) { [1, -1].forEach((s, i) => { const w = Math.sin(t * 6) * s; legs(f, i, w * 0.42 * much, (Math.max(0, Math.cos(t * 6) * s) * 0.8 + 0.06) * much); }); f.body.rotation.x = Math.sin(t * 6) * 0.03 * much; }

/** Where each player goes and what they do, all together. Figure 0 is the scorer; `t` counts from when they arrive. */
function ensemble(all: readonly Figure[], kind: TeamParty, t: number, arrive: number) {
  const n = all.length, k = smooth(t / 0.3), beat = Math.abs(Math.sin(t * 7));
  all.forEach((f, i) => {
    // Spread along the front with the scorer in the middle: 0, 1, -1, 2, -2...
    const slot = i % 2 ? (i + 1) / 2 : -i / 2; let x = 0, z = slot * 0.82, y = 0, turn = 0;
    relax(f);
    if (kind === 'huddle') { const a = (i / n) * Math.PI * 2 + t * 0.55; x = Math.cos(a) * 0.74; z = Math.sin(a) * 0.74; turn = Math.PI - a; y = beat * 0.3; }
    else if (kind === 'row') { z = (i === 0 ? 0 : i) * 0.62 - (n - 1) * 0.31; turn = -Math.PI / 2; }
    else if (kind === 'slides') x = -Math.abs(slot) * 0.55 + 1.5 * (1 - (1 - Math.min(1, t / 0.9)) ** 2);
    else if (kind === 'lift') { if (i === 0) y = 1.32 * smooth(t / 0.45) + beat * 0.12; else { const a = ((i - 1) / (n - 1)) * Math.PI * 2 + 0.6; x = Math.cos(a) * 0.52; z = Math.sin(a) * 0.52; turn = 0; } }
    else if (kind === 'conga') { z = 0; x = 1.4 - i * 0.62 + t * 0.28; }
    else if (kind === 'pile') { x = [0, -0.25, 0.2, -0.1, 0.1, 0][i] ?? 0; z = [0, 0.16, -0.14, 0.08, -0.05, 0][i] ?? 0; }
    else if (kind === 'photo') { x = i % 2 ? -0.35 : 0.25; z = slot * 0.5; }
    else if (kind === 'bowling') { if (i === 0) { x = 1.9; z = 0.5; } else { const q = [[0, 0], [-0.55, -0.4], [-0.55, 0.4], [-1.1, 0], [-1.1, 0.8]][i - 1]!; x = q[0]! - 0.8; z = q[1]! - 0.35; } }
    else if (kind === 'bounce') { const a = (i / n) * Math.PI * 2 + 0.3; if (i) { x = Math.cos(a) * 1.05; z = Math.sin(a) * 1.05; turn = Math.PI - a; } }
    if (arrive < 1) { f.root.position.set(mix(-5.5 - (i % 3) * 0.6, x, arrive), 0, mix(z * 1.7, z, arrive)); f.root.rotation.y = 0; sprint(f, t + arrive + i * 0.21, 1 - smooth((arrive - 0.85) / 0.15) * 0.7); return; }
    f.root.position.set(x, 0, z); f.root.rotation.set(0, turn * k, 0); f.body.position.y = y;
    switch (kind) {
      case 'huddle': arms(f, 0.35, 1.35, 0.35, 0.2, k); f.body.rotation.z = -0.24 * k; f.knees.forEach((q) => { q.rotation.z = -beat * 0.7; }); f.hips.forEach((q) => { q.rotation.z = beat * 0.3; }); break;
      case 'row': { const pull = Math.sin(t * 4.6); f.body.position.y = -0.7 * k; f.hips.forEach((q, j) => q.rotation.set(-side(j) * 0.16, 0, 1.42 * k)); f.knees.forEach((q) => { q.rotation.z = (-0.5 - pull * 0.3) * k; }); f.body.rotation.z = -pull * 0.34 * k; f.hips.forEach((q) => { q.rotation.z += pull * 0.34 * k; }); arms(f, 1.25 - pull * 0.3, 0.12, 0.55 - pull * 0.55, 0.1, k); break; }
      case 'line': { const s = Math.sin(t * 7); f.body.position.y = Math.abs(s) * 0.09; f.root.position.z += Math.sin(t * 3.5) * 0.22 * k; f.body.rotation.x = s * 0.12 * k; [0, 1].forEach((j) => { const b = j ? s : -s; arm(f, j, 1.3 + b * 0.9, 0.5, 0.7, 0, k); f.hips[j]!.rotation.z = Math.max(0, b) * 0.8 * k; f.knees[j]!.rotation.z = -Math.max(0, b) * 1.1 * k; }); break; }
      case 'slides': perform(f, 'slide', t); break;
      case 'cradles': perform(f, 'cradle', t); break;
      case 'guard': f.root.rotation.y = 0; perform(f, 'salute', t - i * 0.07); break;
      case 'griddys': f.root.position.x += Math.min(1.2, t * 0.4) - 0.4; perform(f, 'griddy', t); break;
      case 'conga': { const s = Math.sin(t * 8 + i * 0.5); arms(f, 1.35, 0.1, 0.2, 0.1, k); if (i === 0) arms(f, 2.4 + s * 0.3, 0.5, 0.6, 0, 1); [0, 1].forEach((j) => { const b = j ? s : -s; legs(f, j, Math.max(0, b) * 0.6, Math.max(0, b) * 0.9 + 0.1); }); f.chest.rotation.x = s * 0.16; f.body.position.y = Math.abs(s) * 0.04; break; }
      case 'pile': { const land = smooth((t - i * 0.24) / 0.35); if (land <= 0) { sprint(f, t + i, 1); f.root.position.x = -1.9 - i * 0.35 + t; break; } f.root.position.x = mix(-1.5, x, land) - 0.6; f.root.rotation.y = i * 0.55 * land; f.body.rotation.z = -1.5 * land; f.root.position.y = i * 0.23 * land + Math.sin(land * Math.PI) * 0.35; arms(f, 2.2 * land, 0.7, 0.4, 0, 1); f.head.rotation.z = 0.5 * land; f.knees.forEach((q, j) => { q.rotation.z = -0.5 - Math.sin(t * 8 + i + j * 2) * 0.35; }); break; }
      case 'photo': if (i === 0) perform(f, 'selfie', t); else { const squat = i % 2 === 0; if (squat) [0, 1].forEach((j) => legs(f, j, 1.35 * k, 1.9 * k, 0.3)); arm(f, i % 2, 2.2, 0.4 + Math.sin(t * 6 + i) * 0.1, 0.5, 0, k); arm(f, 1 - (i % 2), 0.4, 1.3, 0.3, 0.3, k); f.head.rotation.x = Math.sin(t * 2 + i) * 0.12; } break;
      case 'bowling': if (i === 0) { const go = smooth((t - 0.35) / 0.35); f.root.rotation.y = Math.PI; arm(f, 0, mix(-0.9, 1.5, go) * k, 0.1, 0.05, 0, 1); arm(f, 1, 0.3, 0.9, 0.3, 0, k); legs(f, 1, 0.75 * k, 0.9 * k); legs(f, 0, -0.5 * k, 0.5 * k); f.body.rotation.z = -0.3 * k; if (t > 1.6) perform(f, 'thump', t - 1.6); } else { const hit = 1.05 + [0, 0.12, 0.16, 0.24, 0.3][i - 1]!, fall = smooth((t - hit) / 0.4), way = i % 2 ? 1 : -1; arms(f, 0.05, fall * 1.5, 0.05, 0, 1); f.body.rotation.z = 1.5 * fall; f.root.rotation.y = way * i * 0.35 * fall; f.body.position.y = Math.sin(fall * Math.PI) * 0.18; f.hips.forEach((q, j) => { q.rotation.z = (0.4 + Math.sin(t * 9 + j * 3) * 0.2) * fall; }); } break;
      case 'bounce': f.body.position.y = Math.abs(Math.sin(t * 6.4 + (i ? 0 : 1.2))) * (i ? 0.26 : 0.36); if (i) { arms(f, 1.25, 0.5, 0.2, 0, k); f.chest.rotation.z = -0.12 * k; } else { arms(f, 0.4, 2.3, 0.25, 0, k); f.head.rotation.z = 0.3 * k; } [0, 1].forEach((j) => legs(f, j, 0.18, 0.4)); break;
      case 'bow': { const down = t < 0.45 ? 0 : Math.max(0, Math.sin((t - 0.45) * 2.5)); f.body.rotation.z = -down * 1.05; f.hips.forEach((q) => { q.rotation.z = down * 1.05; }); arms(f, 0.2 + (1 - down) * 0.3, 2.3 - down * 1.5, 0.05, 0, k); f.body.position.y = -down * 0.12; f.body.position.x = down * 0.2; break; }
      case 'lift': if (i === 0) { f.hips.forEach((q, j) => q.rotation.set(-side(j) * 0.35 * k, 0, 1.25 * k)); f.knees.forEach((q) => { q.rotation.z = -1.35 * k; }); arms(f, 0.3, 2.35 + beat * 0.25, 0.15, 0, k); } else { arms(f, 2.5, 0.25, 0.25, 0.1, k); f.body.position.y = beat * 0.05; f.head.rotation.z = 0.2 * k; } break;
    }
  });
}

export function celebration(canvas: HTMLCanvasElement, kind: Party | TeamParty | Show, together: boolean, scorer: Dress, mates: readonly Dress[], colors: readonly [string, string]) {
  const gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1;
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a1030); scene.fog = new THREE.Fog(0x0a1030, 9, 38);
  const cam = new THREE.PerspectiveCamera(46, 1, 0.05, 120), lam = (color: THREE.ColorRepresentation, more: object = {}) => new THREE.MeshLambertMaterial({ color, ...more });
  scene.add(new THREE.HemisphereLight(0xdfe8ff, 0x3a6a48, 1.9));
  const sun = new THREE.DirectionalLight(0xfff6e0, 2.5); sun.position.set(12, 9, 5); sun.shadow.normalBias = 0.03; sun.shadow.bias = -0.0006; sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 }); scene.add(sun);
  for (let i = -8; i < 3; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 60), lam(i % 2 ? 0x24693a : 0x1d5a30)); m.rotation.x = -Math.PI / 2; m.position.set(i * 4, 0, 0); m.receiveShadow = true; scene.add(m); }
  const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.012, 0, 0, 0.012, 0, 0, 0.004, 1, 0], 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  const N = 5200, grass = new THREE.InstancedMesh(blade, lam(0xffffff, { side: THREE.DoubleSide }), N), at = new THREE.Object3D(), tint = new THREE.Color();
  for (let i = 0; i < N; i++) { at.position.set(mix(-5, 2.2, rnd(i)), 0, mix(-4, 4, rnd(i + 30000))); at.rotation.set((rnd(i + 1) - 0.5) * 0.7, rnd(i + 2) * 3, (rnd(i + 3) - 0.5) * 0.7); at.scale.set(1.6, mix(0.03, 0.065, rnd(i + 4)), 1); at.updateMatrix(); grass.setMatrixAt(i, at.matrix); grass.setColorAt(i, tint.setHSL(mix(0.36, 0.38, rnd(i + 5)), 0.45, mix(0.17, 0.24, rnd(i + 6)))); }
  scene.add(grass);
  // Fans on their feet, in club colors
  const FANS = 1500, fans = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.75, 0.42), lam(0xffffff), FANS), seat: [number, number, number][] = [];
  for (let i = 0; i < FANS; i++) { const row = Math.floor(i / 100); seat.push([-19 - row * 0.85, 0.9 + row * 0.62, ((i % 100) - 50) * 0.62 + (row % 2) * 0.3]); const r = rnd(i); fans.setColorAt(i, tint.set(r < 0.55 ? colors[0] : r < 0.82 ? colors[1] : r < 0.92 ? '#e8e8f0' : '#8a5a3a').multiplyScalar(0.22).lerp(new THREE.Color(0x141c44), 0.35)); }
  scene.add(fans);
  const faces = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 7, 5), lam(0xffffff), FANS); for (let i = 0; i < FANS; i++) faces.setColorAt(i, tint.set(['#e0b48c', '#8a5a3a', '#c89068', '#5c3a26', '#f0c8a4'][Math.floor(rnd(i + 77) * 5)]!).multiplyScalar(0.3).lerp(new THREE.Color(0x141c44), 0.3)); scene.add(faces);
  const flag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.5, 0.05), lam(0xf4f4f4)); flag.position.set(1.5, 0.75, -2.3); flag.castShadow = true; const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.34, 6, 1), lam(colors[0], { side: THREE.DoubleSide })); cloth.position.set(1.5, 1.33, -2.05); cloth.rotation.y = Math.PI / 2; const pole = new THREE.Group(); pole.position.set(1.5, 0, -2.3); flag.position.set(0, 0.75, 0); cloth.position.set(0, 1.33, 0.25); pole.add(flag, cloth); scene.add(pole);

  // A follow spot keeps the eye on the scorer while the crowd stays dark
  const spot = new THREE.SpotLight(0xfff4dc, together ? 44 : 34, 16, 0.5, 0.7, 1.4); spot.position.set(5, 6.5, 2.5); scene.add(spot, spot.target);
  const star = figure(scorer), pals = mates.map((m) => figure(m)); scene.add(star.root, ...pals.map((p) => p.root));
  const BITS = 90, paper = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.012, 0.1), lam(0xffffff), BITS); for (let i = 0; i < BITS; i++) paper.setColorAt(i, tint.set([colors[0], colors[1], '#ffd23f', '#ffffff'][i % 4]!)); scene.add(paper);
  const CENTER = new THREE.Vector3(), seen = new THREE.Vector3(), moving = kind === 'slide' || kind === 'plane' || kind === 'dive', floor = ['meditate', 'slide', 'row', 'slides', 'dive', 'swim', 'pushups', 'worm', 'kneel', 'pile'].includes(kind);
  const eye = new THREE.Vector3(), look = new THREE.Vector3(), show = isShow(kind) ? runShow(kind, { scene, star, pals, colors, eye, look, perform }) : null;
  if (show) { grass.visible = kind !== 'bobsled'; pole.visible = false; spot.intensity = 26; }
  return {
    resize() { const w = innerWidth, h = innerHeight, k = Math.max(1, Math.min(w, h) / 900); gl.setSize(Math.ceil(w / k), Math.ceil(h / k), false); cam.aspect = w / h; cam.fov = w < h ? (show ? 80 : together ? 84 : 66) : 46; cam.updateProjectionMatrix(); },
    draw(t: number) {
      const u = Math.min(1, t / RUN), act = Math.max(0, t - RUN);
      if (show) show(t);
      else if (together) { const all = [star, ...pals]; ensemble(all, kind as TeamParty, act, u); all.forEach((f) => settle(f, t)); }
      else {
      relax(star); star.root.position.set(mix(-5, moving ? -1.8 : 0, u), 0, mix(-1.6, 0, smooth(u))); star.root.rotation.y = 0;
      if (kind === 'slide' || kind === 'dive') star.root.position.x += 1.9 * (1 - (1 - Math.min(1, act / 1)) ** 2);
      if (kind === 'plane') { star.root.position.x += 1.7 * smooth(act / 1.4); star.root.position.z = Math.sin(act * 1.7) * 0.9; star.root.rotation.y = -Math.cos(act * 1.7) * 0.4 * smooth(act / 0.4); }
      if (kind === 'flagkick') { star.root.position.x += 0.75 * smooth(u); star.root.position.z = mix(-1.9, -2.3, u); const hit = Math.max(0, act - 0.52); pole.rotation.z = hit ? -Math.exp(-hit * 1.9) * Math.cos(hit * 11) * 0.85 * Math.min(1, hit * 14) : 0; }
      if (kind === 'swagger' || kind === 'griddy') star.root.position.x += Math.min(1.1, act * 0.35);
      if (u < 1) sprint(star, t, 1 - smooth((u - 0.86) / 0.14) * 0.7); else perform(star, kind as Party, act);
      settle(star, t);
      // Teammates pile in once the celebration has had its moment.
      pals.forEach((p, i) => {
        const go = smooth((t - 2.3 - i * 0.16) / 1.0), z = [-1.05, 1.1, -0.35][i] ?? 0, x = [-0.35, -0.5, -1.05][i] ?? -1; relax(p);
        p.root.position.set(mix(-13 - i * 1.4, star.root.position.x + x, go), 0, mix(z * 3, star.root.position.z * go + z, go)); p.root.rotation.y = go > 0.97 ? -Math.sign(z) * 0.55 : 0;
        if (go < 0.97) sprint(p, t + i * 0.13, 1); else if (COPY.has(kind as Party)) { const { x: px, z: pz } = p.root.position; perform(p, kind as Party, act - i * 0.09); p.root.position.set(px, 0, pz); p.root.rotation.y = 0; }
        else if (i === 0) { arm(p, 1, 1.25, 0.75, 0.35, 0, 1); p.chest.rotation.z = -0.08; p.head.rotation.z = 0.08; } else if (i === 1) { const c = Math.abs(Math.sin(t * 9)); arms(p, 1.15, 0.05 + c * 0.35, 0.95, 0.35, 1); } else { arm(p, 0, 1.45, 0.1, 0.1, 0, 1); arm(p, 1, 0.2, 0.4, 1.5, 0.2, 1); }
        settle(p, t);
      });
      }
      for (let i = 0; i < FANS; i++) { const [x, y, z] = seat[i]!; at.position.set(x, y + Math.sin(t * 3 + Math.floor(i / 100) * 0.9 + (i % 100) * 0.12) * 0.12, z); at.rotation.set(0, 0, 0); at.scale.setScalar(1); at.updateMatrix(); fans.setMatrixAt(i, at.matrix); at.position.y += 0.52; at.updateMatrix(); faces.setMatrixAt(i, at.matrix); }
      fans.instanceMatrix.needsUpdate = faces.instanceMatrix.needsUpdate = true;
      const fall = Math.max(0, t - RUN + 0.1);
      for (let i = 0; i < BITS; i++) { const y = 5.5 + rnd(i) * 3 - fall * (1.3 + rnd(i + 9) * 1.1); at.position.set(mix(-5, -0.7, rnd(i + 20)) + Math.sin(t * 2 + i) * 0.2, fall > 0 ? Math.max(0.03, y) : -5, mix(-4, 4, rnd(i + 40))); at.rotation.set(t * 5 * rnd(i), t * 4, i); at.updateMatrix(); paper.setMatrixAt(i, at.matrix); }
      paper.instanceMatrix.needsUpdate = true; cloth.rotation.y = Math.PI / 2 + Math.sin(t * 6) * 0.35;
      if (show) { cam.position.copy(eye); cam.lookAt(look); spot.target.position.set(star.root.position.x, 1, star.root.position.z); gl.render(scene, cam); return; }
      const close = smooth((t - 0.35) / 0.75), low = floor, aim = together ? 0 : ['dive', 'swim', 'pushups', 'worm', 'kneel', 'flip', 'roll', 'cartwheel'].includes(kind) ? 1 : 0, turn = kind === 'conga' || kind === 'bowling' ? 0.95 : ['dive', 'swim', 'pushups', 'worm', 'kneel', 'flip', 'roll', 'golf', 'darts', 'flagkick', 'pile'].includes(kind) ? 0.72 : 0.2;
      const away = aim ? mix(5, 3.9, close) : together ? mix(6, kind === 'huddle' || kind === 'lift' ? 4.3 : kind === 'conga' || kind === 'bowling' ? 5.6 : 4.9, close) : mix(5, 2.75, close) + smooth((t - 2.7) / 1.1) * 0.7, focus = together ? CENTER.set(kind === 'slides' ? 0.6 : 0, 0, 0) : aim ? CENTER.lerp(star.chest.getWorldPosition(seen).setY(0), t < 0.1 ? 1 : 0.14) : star.root.position, high = mix(0.45, low ? 0.75 : 1.15, close);
      cam.position.set(mix(2.4, focus.x + Math.cos(turn) * away, close), high, mix(1.5, focus.z + Math.sin(turn) * away, close)); cam.lookAt(focus.x, together ? mix(1.1, low ? 0.66 : kind === 'lift' ? 1.55 : 1.0, close) : mix(1.1, low ? 0.72 : 1.12, close) + Math.max(0, star.body.position.y) * (low ? 0 : 0.4), focus.z);
      spot.target.position.set(focus.x, 1, focus.z);
      gl.render(scene, cam);
    },
    dispose() { scrap(scene, gl); },
  };
}
