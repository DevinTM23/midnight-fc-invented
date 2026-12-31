import { expect, type Page } from '@playwright/test';

/** From launch to the home screen, picking a team if there is none yet. */
export async function start(page: Page, team = 'London Lanterns') {
  await page.locator('#splash').click();
  const saved = page.getByRole('list', { name: 'Saved players' }).getByRole('button').first();
  if (await saved.isVisible()) await saved.click();
  else {
    await page.getByLabel('Player name').fill('Tester');
    await page.getByRole('button', { name: 'Log in' }).click();
  }
  await page.getByRole('button', { name: 'Skip' }).click();
  const pick = page.getByRole('heading', { name: 'Pick your team' });
  await expect(pick.or(page.locator('#home-play'))).toBeVisible();
  if (await pick.isVisible()) {
    await page.getByRole('button', { name: team }).click();
    await page.getByRole('button', { name: `Play as ${team}` }).click();
  }
  await expect(page.locator('#home-play')).toBeVisible();
  // Nothing may be painted over the menus, even layers that let clicks through.
  const over = await page.evaluate(() => ['splash', 'splash3d', 'arena', 'cheer', 'replay-view', 'splash-skip', 'ripping', 'pitch', 'labels'].filter((id) => { const s = getComputedStyle(document.getElementById(id)!); return s.display !== 'none' && s.visibility !== 'hidden'; }));
  expect(over).toEqual([]);
}

/** Presses past a stadium flyover if one is playing. */
export async function skipGround(page: Page) {
  const screen = () => page.evaluate(() => document.body.dataset.screen);
  await expect.poll(screen).toMatch(/arena|play/);
  if ((await screen()) === 'arena') await page.keyboard.press('Space');
  await expect(page.locator('#board')).toBeVisible();
}
