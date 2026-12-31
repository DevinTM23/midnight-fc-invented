import { expect, test } from '@playwright/test';
import { skipGround, start } from './start.ts';

test('the Subs button stays in the top left for the whole match', async ({ page }, info) => {
  await page.goto('/'); await start(page); await page.getByRole('button', { name: 'Play match' }).click(); await skipGround(page);
  const subs = page.locator('#subs'), mode = () => page.evaluate(() => (window as any).__game.mode);
  await page.evaluate(() => { const g = (window as any).__game; g.match.turn = 0; g.newPlay(); });
  await expect(subs).toBeVisible(); const box = (await subs.boundingBox())!; expect(box.x).toBeLessThan(30); expect(box.y).toBeLessThan(30);
  // Nothing else in the top bar may cover it.
  for (const id of ['#board', '#open-settings', '#logo']) { const b = (await page.locator(id).boundingBox())!; expect(b.x >= box.x + box.width || b.y >= box.y + box.height, id).toBe(true); }
  const board = (await page.locator('#board').boundingBox())!, gear = (await page.locator('#open-settings').boundingBox())!, logo = (await page.locator('#logo').boundingBox())!;
  expect(board.x).toBeGreaterThanOrEqual(0); expect(gear.x + gear.width <= logo.x || gear.y >= logo.y + logo.height).toBe(true);
  await page.screenshot({ path: info.outputPath('ready.png') });
  await page.locator('#next').click(); await expect.poll(mode).toBe('live'); await expect(subs).toBeVisible();
  // Mid-attack: the match waits while you choose.
  await subs.click(); expect(await mode()).toBe('paused'); await expect(page.locator('.subs')).toContainText('next attack');
  await page.locator('.subs .token[aria-label*="Forward"]').first().click(); await page.locator('.subs .sub:not(:disabled)').first().click();
  await expect(page.locator('.subs')).toContainText('4 of 5 left'); await page.getByRole('button', { name: 'Back to match' }).click();
  expect(await mode()).toBe('paused'); await expect(subs).toBeVisible();
  // The game ignores presses for a moment after play stops.
  await page.waitForTimeout(400); await page.locator('#next').click(); await expect.poll(mode).toBe('live');
});
