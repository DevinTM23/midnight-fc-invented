import { expect, test } from '@playwright/test';
import { skipGround, start } from './start.ts';

test('pack club: start, rip a pack by dragging, play, and climb', async ({ page }, info) => {
  test.setTimeout(45000);
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await start(page);
  await page.getByRole('button', { name: 'Packs' }).click();
  await page.getByRole('button', { name: 'Start my club' }).click();
  await expect(page.getByRole('heading', { name: 'Tester FC' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Division 10' })).toBeVisible();
  await page.screenshot({ path: info.outputPath('hub.png') });
  await page.getByText('Chances per card').first().click();
  await expect(page.getByText('Wonderkid').first()).toBeVisible();
  await expect(page.getByRole('button', { name: /Open a Gold pack/ })).toBeDisabled();

  await page.getByRole('button', { name: /Open a Bronze pack/ }).click();
  const box = (await page.locator('.pack').boundingBox())!;
  await page.mouse.move(box.x + 4, box.y + 14); await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.5, box.y + 14, { steps: 6 });
  await page.screenshot({ path: info.outputPath('pack2.png') });
  await expect(page.locator('.flip')).toHaveCount(0);
  await page.mouse.move(box.x + box.width, box.y + 14, { steps: 6 }); await page.mouse.up();
  await expect(page.locator('.flip')).toHaveCount(3);
  await page.waitForTimeout(1000);
  for (const i of [0, 1, 2]) { await page.locator('.flip').nth(i).click(); await page.waitForTimeout(120); }
  await page.waitForTimeout(800); await page.screenshot({ path: info.outputPath('pack4.png') });
  const card = (await page.locator('.flip').nth(2).boundingBox())!, done = page.getByRole('button', { name: 'Done' });
  expect(card.x + card.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(card.y).toBeGreaterThanOrEqual(0);
  expect(card.y + card.height).toBeLessThan((await done.boundingBox())!.y);
  await done.click();
  // Duplicates are sold on the spot, so there may be fewer than three new cards and a few more coins.
  const club = await page.evaluate(() => { const c = (window as any).__save.club; return { cards: c.squad.length as number, coins: c.coins as number }; });
  expect(club.cards).toBeGreaterThanOrEqual(14); expect(club.cards).toBeLessThanOrEqual(17);
  expect(club.cards === 17 ? club.coins === 18 : club.coins > 18).toBe(true);
  await expect(page.getByText(`${club.cards} cards`)).toBeVisible();
  await expect(page.locator('#club-home .purse b')).toHaveText(String(club.coins));

  await page.getByRole('button', { name: 'My cards' }).click();
  await expect(page.locator('#squad .pick.on')).toHaveCount(11);
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await page.locator('#club-play').click();
  await skipGround(page);
  await expect(page.locator('#home-side')).toContainText('TES');
  await page.evaluate(() => { const g = (window as any).__game; Object.assign(g.match, { period: 2, clock: 9999, score: [3, 0], turn: 0, start: { x: 45, y: 34 } }); g.newPlay(); g.play.outcome = { type: 'tackled', x: 50, y: 34 }; g.mode = 'live'; g.frame(0.02, []); });
  await expect(async () => { if (await page.locator('#next').isVisible()) await page.locator('#next').click({ timeout: 500 }); await expect(page.locator('#board')).toBeHidden({ timeout: 300 }); }).toPass({ timeout: 8000 });
  await expect(page.getByText(/3 points from 1 of 5/)).toBeVisible();
  expect(Number(await page.locator('#club-home .purse b').textContent())).toBe(club.coins + 10);
  await page.reload(); await start(page);
  await page.getByRole('button', { name: 'Packs' }).click();
  await expect(page.getByText(/3 points from 1 of 5/)).toBeVisible();
  expect(errors).toEqual([]);
});
