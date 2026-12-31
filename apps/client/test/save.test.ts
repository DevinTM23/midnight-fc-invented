import { beforeEach, describe, expect, it } from 'vitest';
import { createCareer, recordCareer, TEAMS } from '@pixel-pitch/sim';

const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v), removeItem: (k: string) => store.delete(k) };
const { parseSave, Saves } = await import('../src/save.ts');

describe('saved players and teams', () => {
  beforeEach(() => store.clear());
  it('remembers several players, each with their own teams', () => {
    const a = new Saves();
    a.login('Bella'); a.addCareer(createCareer(1, 0)); a.addCareer(createCareer(2, 5));
    a.login('Sam'); a.addCareer(createCareer(3, 9));
    const b = new Saves();
    expect(b.file.profiles.map((p) => [p.name, p.slots.length])).toEqual([['Bella', 2], ['Sam', 1]]);
    expect(b.file.last).toBe(b.file.profiles[1]!.id);
    b.login('bella');
    expect(b.file.profiles).toHaveLength(2);
    expect(b.career!.me).toBe(5);
    b.open(b.profile!.slots[0]!.id);
    expect(b.career!.me).toBe(0);
  });
  it('deleting one team or player leaves the others alone', () => {
    const s = new Saves();
    s.login('Bella'); s.addCareer(createCareer(1, 0)); s.addCareer(createCareer(2, 5));
    s.removeCareer(s.profile!.active!);
    expect(s.career!.me).toBe(0);
    s.login('Sam'); s.removeProfile(s.profile!.id);
    expect(new Saves().file.profiles.map((p) => p.name)).toEqual(['Bella']);
  });
  it('keeps progress between visits and drops only damaged teams', () => {
    const s = new Saves();
    s.login('Bella'); s.addCareer(createCareer(1, 0)); s.addCareer(createCareer(2, 5));
    recordCareer(s.career!, [2, 1], null); s.store();
    const again = new Saves(); again.login('Bella');
    expect(again.career).toEqual(s.career);
    const file = JSON.parse(store.get('pixel-pitch.save.v2')!);
    file.profiles[0].slots[1].career.me = 99999;
    expect(parseSave(JSON.stringify(file)).profiles[0]!.slots).toHaveLength(1);
    for (const bad of [null, '{', '[]', '{"v":2}', '{"v":2,"profiles":[null,{"id":1}]}']) expect(parseSave(bad).profiles).toEqual([]);
  });
  it('brings over a career from the first version', () => {
    store.set('pixel-pitch.player.v1', 'Bella');
    store.set('pixel-pitch.career.v1', JSON.stringify(createCareer(1, TEAMS[3]!.id)));
    const s = new Saves();
    expect(s.file.profiles[0]).toMatchObject({ name: 'Bella' });
    expect(s.file.profiles[0]!.slots[0]!.career.me).toBe(3);
  });
});
