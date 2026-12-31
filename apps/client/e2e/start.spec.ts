import { expect, test, type Page } from '@playwright/test';
import { skipGround, start } from './start.ts';

const errorsOn = (page: Page) => { const e: string[] = []; page.on('pageerror', (x) => e.push(x.message)); return e; };
/** Ends the current match with a chosen score, through the real full-time path. */
const endMatch = async (page: Page, score: [number, number]) => {
  await page.evaluate((s) => {
    const g = (window as any).__game;
    Object.assign(g.match, { period: 2, clock: 9999, score: s, turn: 0, start: { x: 45, y: 34 } });
    g.newPlay();
    g.play.outcome = { type: 'tackled', x: 50, y: 34 };
    g.mode = 'live'; g.frame(0.02, []);
  }, score);
  // Taps are ignored for a moment after the action stops, so press until the match closes.
  await expect(async () => { if (await page.locator('#next').isVisible()) await page.locator('#next').click({ timeout: 500 }); await expect(page.locator('#board')).toBeHidden({ timeout: 300 }); }).toPass({ timeout: 8000 });
};

test('credits play, then login, how to play, pick a team, home', async ({ page }, info) => {
  const errors = errorsOn(page);
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'Created by Devin with help from Sean' })).toBeVisible();
  for (let i = 1; i <= 6; i++) { await page.waitForTimeout(850); await page.screenshot({ path: info.outputPath(`splash${i}.png`) }); }
  const name = page.getByLabel('Player name');
  await expect(name).toBeFocused({ timeout: 9000 });
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Enter a name to continue.')).toBeVisible();
  await name.fill('<b>Bella</b>');
  await name.press('Enter');
  await expect(page.getByRole('heading', { name: 'Pull back to pass' })).toBeVisible();
  for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Next' }).click();
  await page.locator('#intro-next').click();
  await page.getByRole('button', { name: 'Countries' }).click();
  await page.getByRole('button', { name: 'Japan' }).click();
  await page.screenshot({ path: info.outputPath('team.png') });
  await page.getByRole('button', { name: 'Play as Japan' }).click();
  await expect(page.getByText('Globe Cup qualifying').first()).toBeVisible();
  // The main button must be reachable without scrolling, whatever the screen.
  await expect(page.locator('#home-play')).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath('home.png') });
  // Next launch: the player is remembered with their progress.
  await page.reload();
  await page.locator('#splash').click();
  await page.screenshot({ path: info.outputPath('login.png') });
  await page.getByRole('button', { name: /<b>Bella<\/b>.*Japan, season 1/ }).first().click();
  expect(errors).toEqual([]);
});

test('a season match: scoreboard, watching the defense, and the result counts', async ({ page }, info) => {
  const errors = errorsOn(page);
  await page.goto('/?seed=5');
  await start(page);
  await page.getByRole('button', { name: 'Play match' }).click();
  await skipGround(page);
  await expect(page.locator('#home-side')).toContainText('LLA');
  await page.evaluate(() => { const g = (window as any).__game; g.match.turn = 1; g.newPlay(); });
  await page.getByRole('button', { name: 'Watch' }).click();
  await expect(page.locator('#watch')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip defense' })).toBeVisible();
  await page.getByRole('button', { name: 'Speed 1x' }).click();
  await page.waitForTimeout(900);
  await page.screenshot({ path: info.outputPath('defend.png') });
  await page.locator('#watch-skip').click().catch(() => {});
  await expect(page.locator('#banner')).toBeVisible();
  // Leave and come back to the same match.
  await page.locator('#open-settings').click();
  await page.locator('#set-menu').click();
  await page.getByRole('button', { name: 'Resume match' }).click();
  // The logo is always there and goes home too.
  await page.getByRole('button', { name: 'Main menu' }).click();
  await expect(page.locator('#pitch')).toBeHidden();
  await page.getByRole('button', { name: 'Resume match' }).click();
  await expect(page.locator('#board')).toBeVisible();
  await endMatch(page, [2, 1]);
  await expect(page.locator('.strip')).toContainText('W 2-1');
  await expect(page.locator('.bar .rec')).toHaveText('W1 D0 L0');
  expect(Number(await page.locator('.purse b').textContent())).toBeGreaterThan(15);
  await page.screenshot({ path: info.outputPath('home-after.png') });
  await page.reload();
  await start(page);
  await expect(page.locator('.strip')).toContainText('W 2-1');
  expect(errors).toEqual([]);
});

test('a whole season and cup can be won', async ({ page }, info) => {
  test.setTimeout(60000);
  const errors = errorsOn(page);
  await page.goto('/');
  await start(page);
  for (let i = 0; i < 25; i++) {
    const go = page.locator('#home-play');
    if ((await go.textContent()) === 'Next season') break;
    await go.click();
    await skipGround(page);
    await endMatch(page, [4, 0]);
    await expect(go).toBeVisible();
    if (i === 10) await page.screenshot({ path: info.outputPath('champions.png') });
  }
  await expect(page.getByText('You won the English League and the Crown Cup!')).toBeVisible();
  await page.getByRole('button', { name: 'All tables and results' }).click();
  await page.screenshot({ path: info.outputPath('tables.png') });
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Next season' }).click();
  await expect(page.locator('.bar')).toContainText('Season 2');
  expect(errors).toEqual([]);
});

test('make a tournament and win it', async ({ page }, info) => {
  const errors = errorsOn(page);
  await page.goto('/');
  await start(page);
  await page.getByRole('button', { name: 'Tournaments' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Devin Cup');
  await page.getByLabel('Size', { exact: true }).selectOption('4');
  await page.getByLabel('Choose opponents').selectOption([{ label: 'Brazil' }, { label: 'Carson Lanterns' }]);
  await page.screenshot({ path: info.outputPath('maker.png') });
  await page.getByRole('button', { name: 'Create tournament' }).click();
  await expect(page.locator('#cup')).toContainText('Brazil');
  for (let i = 0; i < 2; i++) { await page.locator('#cup-play').click(); await skipGround(page); await endMatch(page, [3, 1]); }
  await expect(page.getByText('You won it with London Lanterns!')).toBeVisible();
  await page.screenshot({ path: info.outputPath('cup.png') });
  expect(errors).toEqual([]);
});

test('several teams can be saved, and deleting asks first', async ({ page }, info) => {
  await page.goto('/');
  await start(page);
  await page.getByRole('button', { name: 'My teams' }).click();
  await page.getByRole('button', { name: 'Start a new team' }).click();
  await page.getByRole('button', { name: 'London Moths' }).click();
  await page.getByRole('button', { name: 'Play as London Moths' }).click();
  await page.getByRole('button', { name: 'My teams' }).click();
  await page.screenshot({ path: info.outputPath('saves.png') });
  await page.getByRole('button', { name: 'Delete London Lanterns' }).click();
  await page.getByRole('button', { name: 'Keep' }).click();
  await expect(page.getByRole('button', { name: /^London Lanterns/ })).toBeVisible();
  await page.getByRole('button', { name: 'Delete London Lanterns' }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByRole('button', { name: /^London Lanterns/ })).toHaveCount(0);
  await page.getByRole('button', { name: 'Back' }).click();
  await expect(page.locator('.club h2')).toContainText('London Moths');
});

test('practice drills start corners, throw-ins and penalties', async ({ page }, info) => {
  await page.goto('/?seed=5');
  await start(page);
  await page.getByRole('button', { name: 'Practice' }).click();
  for (const [value, heading] of [['corner', 'Corner'], ['throw', 'Throw-in'], ['penalty', 'Penalty']] as const) {
    await page.getByLabel('Practice').selectOption(value);
    await expect(page.getByRole('heading', { name: heading })).toBeVisible();
    await page.waitForTimeout(150);
    await page.screenshot({ path: info.outputPath(`${value}.png`) });
  }
});

test('squad: real players, training, and picking the eleven', async ({ page }, info) => {
  const errors = errorsOn(page);
  await page.goto('/');
  await start(page);
  await page.evaluate(() => { (window as any).__save.career.coins = 300; });
  await page.getByRole('button', { name: 'Squad' }).click();
  await expect(page.getByRole('button', { name: 'Player card for Stanley Shawcross, in the team' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('squad.png') });
  // All cards match in size, and none spills out of the page.
  const sizes = await page.evaluate(() => [...document.querySelectorAll('#squad .tcard')].map((c) => { const r = c.getBoundingClientRect(); return `${Math.round(r.width)}x${Math.round(r.height)}`; }));
  expect(new Set(sizes).size).toBe(1);
  // Side by side, not one long column.
  const row = await page.evaluate(() => { const c = [...document.querySelectorAll('#squad section:nth-of-type(2) .pick')].map((x) => x.getBoundingClientRect()); return c.filter((r) => r.top === c[0]!.top).length; });
  expect(row).toBeGreaterThanOrEqual(page.viewportSize()!.width < 500 ? 2 : 4);
  await page.locator('#squad .pick:not(.on)').first().click();
  await page.getByRole('button', { name: 'Put in the team' }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  const train = page.locator('#squad .pick').filter({ hasText: 'could reach' }).first();
  await train.click();
  await page.getByRole('button', { name: /^Train for/ }).click();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect.poll(async () => Number(await page.locator('#squad .purse b').textContent())).toBeLessThan(300);
  await page.getByRole('button', { name: /^Player card for Stanley Shawcross/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Far-post curler');
  await expect(page.getByRole('dialog').getByRole('img', { name: 'England' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('card.png') });
  await page.getByRole('button', { name: 'Change look' }).click();
  await page.getByRole('button', { name: 'Tone 6 of 6' }).click();
  await page.getByRole('button', { name: 'Red' }).click();
  await page.getByLabel('Hairstyle').selectOption('Afro');
  await page.screenshot({ path: info.outputPath('look.png') });
  await page.getByRole('button', { name: 'Done' }).click();
  expect(await page.evaluate(() => (window as any).__save.file.looks['Stanley Shawcross/ENG'])).toMatchObject({ skin: 6, hair: 4, style: 4 });
  // Selling asks twice.
  const spare = page.locator('#squad .pick:not(.on)').first(), gone = (await spare.getAttribute('aria-label'))!;
  await spare.click();
  await page.getByRole('button', { name: /^Sell for/ }).click();
  await page.getByRole('button', { name: /Tap again/ }).click();
  await expect(page.getByRole('button', { name: gone, exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'All player cards' }).click();
  await page.getByLabel('Team', { exact: true }).selectOption({ label: 'Barcelona Cranes' });
  await expect(page.getByRole('button', { name: 'Octavio Quintana, Forward, Spain' })).toBeVisible();
  await expect(page.locator('#players h2').filter({ hasText: /^(Goalkeepers|Defenders|Midfielders|Forwards)$/ })).toHaveCount(4);
  await page.screenshot({ path: info.outputPath('cards.png') });
  expect(errors).toEqual([]);
});

test('home matches at a famous ground open with a flyover', async ({ page }, info) => {
  test.setTimeout(40000);
  const errors = errorsOn(page);
  await page.goto('/');
  await start(page);
  // Find a match with London Lanterns at home.
  await page.evaluate(() => { const c = (window as any).__save.career; const f = c.league.fixtures.find((x: any) => x.round === 0 && (x.a === c.me || x.b === c.me)); if (f.b === c.me) [f.a, f.b] = [f.b, f.a]; });
  await page.getByRole('button', { name: 'Play match' }).click();
  // First the planet and the city, then the ground itself.
  await expect(page.getByRole('heading', { name: 'London' })).toBeVisible();
  const began = Date.now();
  await page.waitForTimeout(1300); await page.screenshot({ path: info.outputPath('ground1.png') });
  await expect(page.getByRole('heading', { name: 'Lantern Arena' })).toBeVisible();
  await page.waitForTimeout(1300); await page.screenshot({ path: info.outputPath('ground2.png') });
  // It ends by itself after about eight seconds.
  await expect(page.locator('#board')).toBeVisible({ timeout: 12000 });
  const took = Date.now() - began; expect(took).toBeGreaterThan(6500); expect(took).toBeLessThan(12000);
  expect(errors).toEqual([]);
});

test('scouting finds youngsters who can be signed', async ({ page }, info) => {
  const errors = errorsOn(page);
  await page.goto('/');
  await start(page);
  await page.getByRole('button', { name: 'Scout', exact: true }).click();
  await page.getByRole('button', { name: /Send scouts/ }).click();
  await expect(page.locator('.prospect')).toHaveCount(3);
  await page.evaluate(() => { (window as any).__save.career.coins = 300; });
  await page.getByRole('button', { name: 'Back' }).click();
  await page.getByRole('button', { name: 'Scout', exact: true }).click();
  await page.screenshot({ path: info.outputPath('scout.png') });
  const name = (await page.locator('.prospect h2.hide').first().textContent())!;
  await page.getByRole('button', { name: /^Sign/ }).first().click();
  await expect(page.locator('.prospect')).toHaveCount(2);
  await page.getByRole('button', { name: 'Go to squad' }).click();
  await expect(page.getByRole('button', { name: new RegExp(`^Player card for ${name}`) })).toBeVisible();
  await page.reload();
  await start(page);
  await page.getByRole('button', { name: 'Squad' }).click();
  await expect(page.getByRole('button', { name: new RegExp(`^Player card for ${name}`) })).toBeVisible();
  expect(errors).toEqual([]);
});

test('another team can bid for a player, and stars ask twice', async ({ page }, info) => {
  const errors = errorsOn(page);
  await page.goto('/');
  await start(page);
  const bid = () => page.evaluate(() => { const c = (window as any).__save.career, p = c.squad.find((x: any) => x.pos === 'DF' && !c.lineup.includes(x.id)); c.offer = { player: p.id, team: 9, left: 2, price: 41 }; p.rating = p.potential = 6; return p.name as string; });
  const home = async () => { await page.getByRole('button', { name: 'My teams' }).click(); await page.getByRole('button', { name: 'Back' }).click(); };
  const name = await bid(); await home();
  await expect(page.locator('.bid')).toContainText(`want ${name}`);
  await expect(page.locator('#home-play')).toBeInViewport({ ratio: 1 });
  await page.screenshot({ path: info.outputPath('offer.png') });
  await page.getByRole('button', { name: 'Accept 41 coins' }).click();
  await expect(page.locator('.bid')).toHaveCount(0);
  await expect(page.locator('#home .purse b')).toHaveText('56');
  expect(await page.evaluate((n) => (window as any).__save.career.squad.some((x: any) => x.name === n), name)).toBe(false);
  await page.evaluate(() => { const c = (window as any).__save.career, p = c.squad.find((x: any) => x.name === 'Stanley Shawcross'); c.offer = { player: p.id, team: 9, left: 2, price: 80 }; }); await home();
  await page.getByRole('button', { name: 'Accept 80 coins' }).click();
  await expect(page.getByRole('button', { name: 'Sell Stanley Shawcross? Tap again' })).toBeVisible();
  await expect(page.locator('#home .purse b')).toHaveText('56');
  const kept = await bid(); await home();
  await page.getByRole('button', { name: 'Refuse' }).click();
  await expect(page.locator('#home .purse b')).toHaveText('56');
  expect(await page.evaluate((n) => (window as any).__save.career.squad.some((x: any) => x.name === n), kept)).toBe(true);
  expect(errors).toEqual([]);
});

test('scoring in a match sets off the scorer\'s celebration', async ({ page }, info) => {
  const errors = errorsOn(page);
  await page.goto('/');
  await start(page, 'Manchester Jackdaws');
  await page.getByRole('button', { name: 'Play match' }).click();
  await skipGround(page);
  const score = () => page.evaluate(() => {
    const g = (window as any).__game, a = g.info.elevens[0].attackers, i = a.findIndex((c: any) => c.name === 'Halvor Sundby');
    g.match.turn = 0; g.newPlay(); g.mode = 'live'; g.play.ball.kicker = i; g.play.outcome = { type: 'goal', x: 105, y: 34 }; g.frame(0.02, []);
    return i as number;
  });
  expect(await score()).toBeGreaterThanOrEqual(0);
  await expect(page.getByRole('heading', { name: 'GOAL! Sundby' })).toBeVisible();
  await expect(page.locator('#banner')).toBeHidden();
  const began = Date.now();
  await page.waitForTimeout(1900); await page.screenshot({ path: info.outputPath('cheer.png') });
  await expect(page.locator('#cheer')).toBeHidden({ timeout: 9000 });
  const took = Date.now() - began; expect(took).toBeGreaterThan(2800); expect(took).toBeLessThan(8500);
  await expect(page.locator('#banner')).toBeVisible();
  // Any key skips it, without also pressing the button behind it.
  await page.waitForTimeout(400);
  await score();
  await expect(page.locator('#cheer')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.locator('#cheer')).toBeHidden();
  expect(await page.evaluate(() => (window as any).__game.mode)).toBe('result');
  // And it can be switched off.
  await page.locator('#open-settings').click(); await page.getByLabel('Goal celebrations').uncheck(); await page.getByRole('button', { name: 'Done' }).click();
  await score(); await page.waitForTimeout(700);
  await expect(page.locator('#cheer')).toBeHidden(); await expect(page.locator('#banner')).toBeVisible();
  expect(errors).toEqual([]);
});

test('every skip button says what it skips', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip intro' }).click();
  await page.getByLabel('Player name').fill('Tester');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('button', { name: 'Skip lesson' })).toBeVisible();
});

test('a goal is shown again in 3D, and any attack can be watched again', async ({ page }, info) => {
  test.setTimeout(45000);
  const errors = errorsOn(page);
  await page.goto('/');
  await start(page, 'Liverpool Drummers');
  await page.evaluate(() => { const c = (window as any).__save.career; const f = c.league.fixtures.find((x: any) => x.round === 0 && (x.a === c.me || x.b === c.me)); if (f.b === c.me) [f.a, f.b] = [f.b, f.a]; });
  await page.getByRole('button', { name: 'Play match' }).click();
  await expect(page.getByRole('heading', { name: 'Drummer Arena' })).toBeVisible({ timeout: 8000 });
  await page.getByRole('button', { name: 'Skip stadium' }).click();
  // A short attack that ends in the net.
  await page.evaluate(() => {
    const g = (window as any).__game; g.match.turn = 0; g.newPlay(); g.mode = 'live';
    // Nobody near enough to win the ball first.
    for (let i = 0; i < 80; i++) { for (const q of g.play.players) if (q.role === 'defender') { q.x = 2; q.stun = 9; } g.frame(1 / 60, []); }
    if (g.play.outcome) throw new Error('The attack ended early');
    g.play.ball.kicker = 1; g.play.outcome = { type: 'goal', x: 105, y: 34 }; g.frame(1 / 60, []);
  });
  await page.getByRole('button', { name: 'Skip celebration' }).click();
  await expect(page.getByRole('heading', { name: 'Instant replay' })).toBeVisible();
  await expect(page.locator('#banner')).toBeHidden();
  await page.waitForTimeout(1200); await page.screenshot({ path: info.outputPath('replay.png') });
  await expect(page.locator('#replay-view')).toBeHidden({ timeout: 12000 });
  // It can be asked for again, and skipped.
  await page.getByRole('button', { name: 'Watch replay' }).click();
  await page.getByRole('button', { name: 'Skip replay' }).click();
  await expect(page.locator('#replay-view')).toBeHidden(); await expect(page.locator('#banner')).toBeVisible();
  expect(await page.evaluate(() => (window as any).__game.mode)).toBe('result');
  expect(errors).toEqual([]);
});
