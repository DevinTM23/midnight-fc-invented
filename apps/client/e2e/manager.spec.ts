import { expect, test, type Page } from '@playwright/test';
import { skipGround, start } from './start.ts';
const errorsOn = (page: Page) => { const e: string[] = []; page.on('pageerror', (x) => e.push(x.message)); return e; };
const career = (page: Page) => page.evaluate(() => { const c = (window as any).__save.career; return { coins: c.coins, lineup: c.lineup.slice(), names: c.squad.map((p: any) => p.name), shape: c.shape }; });

test('formation: see the team, change shape, and swap a starter', async ({ page }, info) => {
  const errors = errorsOn(page); await page.goto('/'); await start(page);
  await page.getByRole('button', { name: 'Squad' }).click(); await page.getByRole('button', { name: 'Formation' }).click();
  await expect(page.locator('.token')).toHaveCount(11);
  await page.getByRole('button', { name: '4-4-2' }).click(); expect((await career(page)).shape).toBe('4-4-2'); await expect(page.locator('.token')).toHaveCount(11);
  // Nobody hangs off the edge of the pitch.
  const box = (await page.locator('.board').boundingBox())!; for (const t of await page.locator('.token').all()) { const b = (await t.boundingBox())!; expect(b.x + b.width / 2).toBeGreaterThan(box.x); expect(b.x + b.width / 2).toBeLessThan(box.x + box.width); expect(b.y).toBeGreaterThan(box.y - 6); }
  const before = (await career(page)).lineup as number[];
  await page.screenshot({ path: info.outputPath('formation.png') });
  const out = page.locator('.token[aria-label*="Midfielder"]').first(); await out.click(); await page.locator('.sub:not(:disabled)').first().click();
  const after = (await career(page)).lineup as number[]; expect(after.filter((x) => !before.includes(x))).toHaveLength(1);
  await page.reload(); await start(page); expect((await career(page)).shape).toBe('4-4-2'); expect(errors).toEqual([]);
});

test('transfers: buy a player, then swap one with coins on top', async ({ page }, info) => {
  const errors = errorsOn(page); await page.goto('/'); await start(page); await page.evaluate(() => { (window as any).__save.career.coins = 400; });
  await page.getByRole('button', { name: 'Transfers' }).click(); await page.getByRole('searchbox', { name: 'Player name' }).fill('Halvor Sundby');
  await expect(page.locator('.deal')).toHaveCount(1); await page.screenshot({ path: info.outputPath('market.png') });
  await page.getByRole('button', { name: /Make a deal for Halvor Sundby/ }).click(); await expect(page.locator('.talks .yes')).toBeVisible();
  // Too little is refused, and says how much is missing.
  await page.getByLabel(/Your coins/).fill('10'); await expect(page.locator('.talks .no')).toContainText('more coins'); await expect(page.locator('#deal-go')).toBeDisabled();
  await page.locator('.mine .sub:not(:disabled)').first().click(); await expect(page.locator('.talks .yes')).toBeVisible(); await page.screenshot({ path: info.outputPath('talks.png') });
  const old = await career(page); await page.locator('#deal-go').click(); await expect(page.getByRole('heading', { name: 'Deal done!' })).toBeVisible();
  const now = await career(page); expect(now.names).toContain('Halvor Sundby'); expect(now.names.length).toBe(old.names.length); expect(now.coins).toBeLessThan(old.coins);
  await page.getByRole('button', { name: 'Go to formation' }).click(); await expect(page.locator('.sheet')).toContainText('Sundby');
  await page.reload(); await start(page); expect((await career(page)).names).toContain('Halvor Sundby'); expect(errors).toEqual([]);
});

test('substitutions: tired players come off for this match only', async ({ page }, info) => {
  const errors = errorsOn(page); await page.goto('/'); await start(page); await page.getByRole('button', { name: 'Play match' }).click(); await skipGround(page);
  await page.evaluate(() => { const g = (window as any).__game; g.match.period = 2; g.match.clock = 30; g.match.turn = 0; g.newPlay(); });
  const usual = (await career(page)).lineup; await page.getByRole('button', { name: 'Substitutions' }).click(); await expect(page.locator('.subs')).toContainText('5 of 5 left');
  const off = page.locator('.subs .token[aria-label*="Forward"]').first(), name = (await off.locator('.who').textContent())!; await off.click(); await page.screenshot({ path: info.outputPath('subs.png') }); await page.locator('.subs .sub:not(:disabled)').first().click();
  await expect(page.locator('.subs')).toContainText('4 of 5 left'); await expect(page.locator('.subs .sub:disabled')).toContainText([name]);
  await page.getByRole('button', { name: 'Back to match' }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__game.info.elevens[0].attackers.map((c: any) => c.name).join())).not.toContain(name);
  expect((await career(page)).lineup).toEqual(usual); await expect(page.locator('#banner')).toBeVisible(); expect(errors).toEqual([]);
});

test('fouls lead to free kicks with a wall, and to penalties in the box', async ({ page }, info) => {
  const errors = errorsOn(page); await page.goto('/'); await start(page); await page.getByRole('button', { name: 'Play match' }).click(); await skipGround(page);
  const end = (type: string, x: number, y: number) => page.evaluate(([type, x, y]) => { const g = (window as any).__game; g.match.turn = 0; g.newPlay(); g.mode = 'live'; g.play.outcome = { type, x, y }; g.frame(0.02, []); }, [type, x, y] as const);
  await end('foul', 80, 28); await expect(page.locator('#title')).toHaveText('Foul!'); await page.getByRole('button', { name: 'Take free kick' }).click();
  expect(await page.evaluate(() => { const p = (window as any).__game.play; return p.restart; })).toBe('free'); await page.waitForTimeout(900); await page.screenshot({ path: info.outputPath('freekick.png') });
  await end('handball', 97, 34); await expect(page.locator('#title')).toHaveText('Handball!'); await expect(page.locator('#detail')).toContainText('penalty'); await page.getByRole('button', { name: 'Take penalty' }).click();
  expect(await page.evaluate(() => (window as any).__game.play.penalty)).toBe(true);
  // A penalty scored during play counts, and is celebrated.
  await page.evaluate(() => { const g = (window as any).__game; g.mode = 'live'; g.play.ball.kicker = 0; g.play.outcome = { type: 'goal', x: 105, y: 34 }; g.frame(0.02, []); });
  await expect(page.getByRole('button', { name: 'Skip celebration' })).toBeVisible(); expect(await page.evaluate(() => (window as any).__game.match.score[0])).toBe(1); expect(errors).toEqual([]);
});

test('two people can play on one device, taking turns to attack', async ({ page }, info) => {
  const errors = errorsOn(page); await page.goto('/'); await start(page); await page.getByRole('button', { name: '2 players' }).click();
  await page.locator('#vs-name-0').fill('Ann'); await page.locator('#vs-name-1').fill('Bo'); await page.locator('#vs-team-1').selectOption({ label: 'Barcelona Cranes' }); await page.screenshot({ path: info.outputPath('versus.png') });
  await page.getByRole('button', { name: 'Kick off' }).click(); await skipGround(page);
  await page.evaluate(() => { const g = (window as any).__game; g.match.turn = 1; g.newPlay(); }); await expect(page.locator('#title')).toHaveText('Bo: your attack');
  expect(await page.evaluate(() => { const g = (window as any).__game; return [g.watching, g.play.aimSpeed < 1]; })).toEqual([false, true]);
  await page.evaluate(() => { const g = (window as any).__game; g.mode = 'live'; g.play.outcome = { type: 'saved', x: 100, y: 34 }; g.frame(0.02, []); }); await expect(page.locator('#next')).toHaveText('Ann to attack'); await expect(page.locator('#skip')).toBeHidden();
  const coins = (await career(page)).coins; await page.evaluate(() => { const g = (window as any).__game; g.newPlay(); Object.assign(g.match, { period: 2, clock: 999, score: [0, 2] }); g.mode = 'live'; g.play.outcome = { type: 'saved', x: 100, y: 34 }; g.frame(0.02, []); }); await expect(page.locator('#title')).toHaveText('Bo wins!');
  await page.waitForTimeout(400); await page.locator('#next').click(); await expect(page.locator('#versus')).toBeVisible(); expect((await career(page)).coins).toBe(coins); expect(errors).toEqual([]);
});
