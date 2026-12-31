import { expect, test, type Page } from '@playwright/test';
import { start } from './start.ts';

const state = (page: Page) => page.evaluate(() => {
  const g = (window as any).__game;
  return { mode: g.mode, tick: g.play.tick, owner: g.play.ball.owner, aim: g.play.aim, outcome: g.play.outcome?.type ?? null };
});

/** Credits, login, intro, team, then practice, as a player would. */
async function enter(page: Page) {
  await start(page);
  await page.getByRole('button', { name: 'Practice' }).click();
}

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=5');
  await enter(page);
  await expect(page.getByRole('button', { name: 'Kick off' })).toBeVisible();
  expect(errors).toEqual([]);
});

test('drag back aims, release kicks', async ({ page }, info) => {
  await page.screenshot({ path: info.outputPath('ready.png') });
  await page.locator('#next').click();
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width * 0.6, height * 0.5);
  await page.mouse.down();
  await page.mouse.move(width * 0.6 - 60, height * 0.5 + 10, { steps: 4 });
  await expect.poll(async () => (await state(page)).aim?.x ?? 0).toBeGreaterThan(0.3);
  await page.screenshot({ path: info.outputPath('aim.png') });
  await page.mouse.up();
  await expect.poll(async () => { const s = await state(page); return s.owner !== 0 || s.outcome !== null; }).toBe(true);
  await page.waitForTimeout(250);
  await page.screenshot({ path: info.outputPath('flight.png') });
});

test('doing nothing still ends the play', async ({ page }, info) => {
  test.setTimeout(60000);
  await page.locator('#next').click();
  await expect.poll(async () => (await state(page)).mode, { timeout: 40000 }).toBe('result');
  await expect(page.getByRole('heading')).not.toBeEmpty();
  await page.screenshot({ path: info.outputPath('result.png') });
  await page.waitForTimeout(400);
  await page.locator('#next').click();
  expect((await state(page)).mode).toBe('ready');
});

test('leaving the tab pauses the play', async ({ page }) => {
  await page.locator('#next').click();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.getByRole('button', { name: 'Resume' })).toBeVisible();
  const before = (await state(page)).tick;
  await page.waitForTimeout(500);
  expect((await state(page)).tick).toBe(before);
  await page.locator('#next').click();
  await expect.poll(async () => (await state(page)).tick).toBeGreaterThan(before);
});

test('a shot into the corner can score and is counted', async ({ page }, info) => {
  // Start close in with the defense out of the way, then shoot with a real drag.
  await page.evaluate(() => {
    const g = (window as any).__game;
    g.newPlay();
    for (const p of g.play.players) if (p.id === 0) { p.x = 88; p.y = 34; }
    Object.assign(g.play.ball, { x: 88, y: 34 });
    for (const p of g.play.players) if (p.team === 1) { p.x = 5; p.y = 2; p.stun = 999; }
  });
  await page.locator('#next').click();
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width * 0.7, height * 0.5);
  await page.mouse.down();
  await page.mouse.move(width * 0.7 - 60, height * 0.5, { steps: 4 });
  await page.waitForTimeout(250);
  await page.screenshot({ path: info.outputPath('shot-aim.png') });
  await page.mouse.up();
  await expect(page.getByRole('heading', { name: 'GOAL!' })).toBeVisible({ timeout: 6000 });
  await expect(page.locator('#tally')).toHaveText('1 / 1');
  await page.screenshot({ path: info.outputPath('goal.png') });
});

test('settings change the magnet, are remembered, and can be reset', async ({ page }, info) => {
  await page.getByRole('button', { name: 'Settings' }).click();
  const magnet = page.getByRole('slider', { name: 'Pass magnet size' });
  await magnet.fill('3.5');
  await page.getByRole('slider', { name: 'Aim sensitivity' }).fill('1.5');
  await page.screenshot({ path: info.outputPath('settings.png') });
  await page.getByRole('button', { name: 'Done' }).click();
  const assist = () => page.evaluate(() => (window as any).__game.play.assist);
  expect(await assist()).toBe(3.5);
  await page.reload();
  await enter(page);
  expect(await assist()).toBe(3.5);

  await page.getByRole('button', { name: 'Kick off' }).click();
  const { width, height } = page.viewportSize()!;
  await page.mouse.move(width * 0.6, height * 0.5);
  await page.mouse.down();
  await page.mouse.move(width * 0.6 - 18, height * 0.5 + 9, { steps: 3 });
  await page.waitForTimeout(220);
  await page.screenshot({ path: info.outputPath('magnet.png') });
  await page.mouse.up();

  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(magnet).toHaveValue('3');
  await page.getByRole('button', { name: 'Done' }).click();
});

test('goalkeeper ability setting reaches the game, and a post hit rebounds live', async ({ page }, info) => {
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('slider', { name: 'Goalkeeper ability' }).fill('9');
  await page.getByRole('button', { name: 'Done' }).click();
  expect(await page.evaluate(() => (window as any).__game.play.keeper)).toBe(9);
  await page.evaluate(() => {
    const g = (window as any).__game;
    g.newPlay();
    for (const p of g.play.players) if (p.team === 1) { p.x = 5; p.y = 2; p.stun = 999; }
    // Camera starts at the kick-off spot; let it catch up before the shot.
    Object.assign(g.play.ball, { x: 96, y: 28.4, z: 0.8, vx: 24, vy: 0, vz: 1.8, owner: -1, kicker: 0, shot: true, age: 0.2 });
  });
  await page.waitForTimeout(700);
  await page.locator('#next').click();
  await expect(page.getByText('Off the post!')).toBeVisible();
  await page.screenshot({ path: info.outputPath('post.png') });
  expect(await page.evaluate(() => (window as any).__game.play.ball.shot)).toBe(false);
});

test('the keeper dives at a shot', async ({ page }, info) => {
  await page.evaluate(() => {
    const g = (window as any).__game;
    g.newPlay();
    for (const p of g.play.players) if (p.id === 0) { p.x = 88; p.y = 34; }
    Object.assign(g.play.ball, { x: 88, y: 34 });
    Object.assign(g.play.ball, { x: 90, y: 34, z: 0.1, vx: 23, vy: -3.6, vz: 4, owner: -1, kicker: 0, shot: true, age: 0 });
  });
  await page.waitForTimeout(700);
  await page.locator('#next').click();
  await page.waitForFunction(() => { const g = (window as any).__game; if (g.play.ball.x > 100 && g.mode === 'live') { g.pause(); return true; } return g.mode !== 'live'; }, null, { polling: 'raf' });
  await page.screenshot({ path: info.outputPath('dive.png') });
});

test('a short pull straight from the player kicks off and passes', async ({ page }, info) => {
  await page.waitForTimeout(500);
  const at = await page.evaluate(() => {
    const p = (window as any).__game.play.players[0];
    const v = (window as any).__view;
    return { x: (v.ox + p.x * 7) * v.scale, y: (v.oy + p.y * 5 - 5) * v.scale };
  });
  await page.mouse.move(at.x, at.y);
  await page.mouse.down();
  await page.mouse.move(at.x - 60, at.y + 6, { steps: 3 });
  await page.waitForTimeout(80);
  await page.screenshot({ path: info.outputPath('sling.png') });
  expect((await state(page)).aim.x).toBeGreaterThan(0.3);
  await page.mouse.move(at.x - 20, at.y, { steps: 2 });
  await page.mouse.up();
  await expect.poll(async () => { const s = await state(page); return s.owner !== 0 || s.outcome !== null; }).toBe(true);
});

for (const how of ['key', 'button'] as const) test(`a bicycle kick with the ${how}`, async ({ page }, info) => {
  await page.evaluate(() => {
    const g = (window as any).__game;
    g.newPlay();
    const s = g.play;
    s.offsideOn = false;
    for (const p of s.players) if (p.team === 1 && p.role !== 'keeper') { p.x = 5; p.y = 2; p.stun = 999; }
    Object.assign(s.players[0], { x: 86, y: 14 }); Object.assign(s.players[1], { x: 92, y: 34 });
    for (const i of [2, 3, 4, 5]) Object.assign(s.players[i], { x: 40, y: 50 });
    Object.assign(s.ball, { x: 86.5, y: 14, owner: 0 });
    g.mode = 'live';
    g.frame(0.02, [{ action: 'kick', x: 0.16, y: 0.4 }]);
  });
  const bike = page.locator('#bike');
  await expect(bike).toBeVisible();
  if (how === 'key') await page.keyboard.press('b'); else await bike.dispatchEvent('pointerdown');
  await page.waitForFunction(() => { const g = (window as any).__game; if (g.play.bicycle) { return true; } return g.play.event?.kind === 'bicycle' || g.play.event?.kind === 'whiff'; }, null, { polling: 'raf' });
  await page.screenshot({ path: info.outputPath(`bike-${how}.png`) });
  await expect(page.getByText(/Bicycle kick!|Missed it!/)).toBeVisible();
});

test('the right arrow shoots near goal, and says so when too far out', async ({ page }) => {
  const place = (x: number) => page.evaluate((x) => {
    const g = (window as any).__game;
    g.newPlay();
    Object.assign(g.play.players[0], { x, y: 34 }); Object.assign(g.play.ball, { x, y: 34 });
    for (const p of g.play.players) if (p.team === 1 && p.role !== 'keeper') { p.x = 5; p.y = 2; p.stun = 999; }
    g.mode = 'live';
  }, x);
  await place(50);
  await page.keyboard.press('ArrowRight');
  await expect(page.getByText('No shot from here!')).toBeVisible();
  expect(await page.evaluate(() => { const p = (window as any).__game.play; return [p.ball.owner, p.move]; })).toEqual([0, null]);
  await place(88);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => page.evaluate(() => { const p = (window as any).__game.play; return p.ball.shot || p.outcome !== null || p.event !== null; })).toBe(true);
});

test('rapid up taps and holding the key both keep the player moving', async ({ page }) => {
  await page.evaluate(() => { const g = (window as any).__game; g.newPlay(); for (const p of g.play.players) if (p.team === 1) { p.x = 5; p.y = 2; p.stun = 999; } g.mode = 'live'; });
  const y = () => page.evaluate(() => (window as any).__game.play.players[0].y as number);
  let last = await y();
  for (let i = 0; i < 5; i++) { await page.keyboard.press('ArrowUp'); await page.waitForTimeout(110); const now = await y(); expect(now).toBeLessThan(last - 0.4); last = now; }
  await page.keyboard.down('ArrowDown'); await page.waitForTimeout(700); await page.keyboard.up('ArrowDown');
  expect(await y()).toBeGreaterThan(last + 3);
});

for (const how of ['key', 'button'] as const) test(`a signature move with the ${how}`, async ({ page }) => {
  await page.evaluate(() => { const g = (window as any).__game; g.newPlay(); const s = g.play; for (const p of s.players) if (p.team === 1) { p.x = 5; p.y = 2; p.stun = 999; } s.players[0].special = 'burst'; g.mode = 'live'; });
  const star = page.locator('#special');
  await expect(star).toContainText('Knock and run');
  if (how === 'key') await page.keyboard.press('m'); else await star.dispatchEvent('pointerdown');
  await expect(page.getByText('Knock and run!')).toBeVisible();
  await expect(star).toBeHidden();
});
