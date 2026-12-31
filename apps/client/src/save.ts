import { BEARD_STYLES, HAIR_COLORS, HAIR_STYLES, parseCareer, parseClub, parseCup, type Card, type Career, type Cup, type Look, type PackClub } from '@pixel-pitch/sim';
import { cleanName } from './player.ts';

/** Everyone who plays on this device, each with their own teams and tournament. */
export interface Slot { id: string; career: Career }
export interface Profile { id: string; name: string; slots: Slot[]; active: string | null; cup: Cup | null; club: PackClub | null }
export interface SaveFile {
  v: 2; profiles: Profile[]; last: string | null;
  /** Changes made to how real players look, by name and nation. Shared by everyone on this device. */
  looks: Record<string, Look>;
}
export const MAX_SLOTS = 8;

const KEY = 'pixel-pitch.save.v2';
const OLD = { career: 'pixel-pitch.career.v1', cup: 'pixel-pitch.cup.v1', name: 'pixel-pitch.player.v1' };

/** Reads a save file, keeping every part that is still good and dropping only what is damaged. */
export function parseSave(text: string | null): SaveFile {
  const empty: SaveFile = { v: 2, profiles: [], last: null, looks: {} };
  let raw: any;
  try { raw = JSON.parse(text ?? 'null'); } catch { return empty; }
  if (raw?.v !== 2 || !Array.isArray(raw.profiles)) return empty;
  const seen = new Set<string>();
  const id = (v: unknown) => (typeof v === 'string' && v.length > 0 && v.length <= 64 && !seen.has(v) ? (seen.add(v), v) : null);
  const profiles: Profile[] = [];
  for (const p of raw.profiles) {
    const pid = id(p?.id), name = typeof p?.name === 'string' ? cleanName(p.name) : '';
    if (!pid || !name) continue;
    const slots: Slot[] = [];
    for (const s of Array.isArray(p.slots) ? p.slots : []) {
      const career = parseCareer(JSON.stringify(s?.career ?? null)), sid = career && id(s.id);
      if (career && sid) slots.push({ id: sid, career });
    }
    profiles.push({ id: pid, name, slots, active: slots.find((s) => s.id === p.active)?.id ?? slots[0]?.id ?? null, cup: parseCup(JSON.stringify(p.cup ?? null)), club: parseClub(JSON.stringify(p.club ?? null)) });
  }
  const looks: Record<string, Look> = {};
  const whole = (n: unknown, lo: number, hi: number): n is number => Number.isInteger(n) && (n as number) >= lo && (n as number) <= hi;
  if (raw.looks && typeof raw.looks === 'object') for (const [k, v] of Object.entries(raw.looks as Record<string, Look>).slice(0, 5000))
    if (k.length <= 80 && whole(v?.skin, 1, 6) && whole(v?.hair, 0, HAIR_COLORS - 1)) looks[k] = { skin: v.skin, hair: v.hair, ...(whole(v.style, 0, HAIR_STYLES - 1) ? { style: v.style } : {}), ...(whole(v.beard, 0, BEARD_STYLES - 1) ? { beard: v.beard } : {}) };
  return { v: 2, looks, profiles, last: profiles.find((p) => p.id === raw.last)?.id ?? profiles[0]?.id ?? null };
}

const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };

export class Saves {
  file: SaveFile;
  profile: Profile | null = null;
  constructor() {
    this.file = parseSave(read(KEY));
    // Bring over progress from the first version of the game.
    const name = cleanName(read(OLD.name) ?? '');
    if (!read(KEY) && name) {
      this.login(name);
      const career = parseCareer(read(OLD.career));
      if (career) this.addCareer(career);
      this.profile!.cup = parseCup(read(OLD.cup));
      this.profile = null;
      this.store();
    }
  }
  /** Signs in by name, creating the player the first time. Names ignore upper and lower case. */
  login(name: string) {
    let p = this.file.profiles.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!p) { p = { id: crypto.randomUUID(), name, slots: [], active: null, cup: null, club: null }; this.file.profiles.push(p); }
    this.profile = p;
    this.file.last = p.id;
    this.store();
  }
  removeProfile(id: string) {
    this.file.profiles = this.file.profiles.filter((p) => p.id !== id);
    if (this.profile?.id === id) this.profile = null;
    if (this.file.last === id) this.file.last = this.file.profiles[0]?.id ?? null;
    this.store();
  }
  get career(): Career | null { return this.profile?.slots.find((s) => s.id === this.profile!.active)?.career ?? null; }
  get club(): PackClub | null { return this.profile?.club ?? null; }
  set club(c: PackClub | null) { if (this.profile) this.profile.club = c; }
  get cup(): Cup | null { return this.profile?.cup ?? null; }
  set cup(c: Cup | null) { if (this.profile) this.profile.cup = c; }
  addCareer(career: Career) {
    if (!this.profile || this.profile.slots.length >= MAX_SLOTS) return;
    const slot = { id: crypto.randomUUID(), career };
    this.profile.slots.push(slot);
    this.profile.active = slot.id;
    this.store();
  }
  open(slot: string) { if (this.profile) { this.profile.active = slot; this.store(); } }
  removeCareer(slot: string) {
    const p = this.profile;
    if (!p) return;
    p.slots = p.slots.filter((s) => s.id !== slot);
    if (p.active === slot) p.active = p.slots[0]?.id ?? null;
    this.store();
  }
  store() {
    try { localStorage.setItem(KEY, JSON.stringify(this.file)); } catch { /* private window: progress lasts for this visit */ }
  }
}
export const save = new Saves();

const lookKey = (c: Card) => `${c.name}/${c.nat}`;
export const lookOf = (c: Card): Look => (c.made ? c.look : save.file.looks[lookKey(c)] ?? c.look);
/** Whether someone has changed how this real player looks, which replaces their photo. */
export const ownLook = (c: Card) => !c.made && lookKey(c) in save.file.looks;
export function clearLook(c: Card) { delete save.file.looks[lookKey(c)]; save.store(); }
export function setLook(c: Card, look: Look) { if (c.made) c.look = look; else save.file.looks[lookKey(c)] = look; save.store(); }
