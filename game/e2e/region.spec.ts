import { expect, test } from '@playwright/test';
import { onboard, playUnit } from './helpers';

test('the A1 town shows the map and a unit list with locks', async ({ page }) => {
  await onboard(page, 'en');
  await page.getByRole('link', { name: 'Enter Pueblo de Sol' }).click();

  await expect(page.getByRole('heading', { name: 'Pueblo de Sol', level: 1 })).toBeVisible();
  // The town (Phaser) is loaded on demand and is large in dev mode.
  await expect(page.locator('.town-canvas[data-ready="true"] canvas')).toBeVisible({ timeout: 20_000 });

  const units = page.getByRole('list', { name: 'Units' }).getByRole('listitem');
  await expect(units).toHaveCount(3);
  await expect(units.nth(1).getByText('Finish the unit before it to unlock')).toBeVisible();
  await expect(units.nth(1).getByRole('link')).toHaveCount(0);

  await units.nth(0).getByRole('link', { name: /Play/ }).click();
  await expect(page.getByRole('heading', { name: '¡Hola!', level: 1 })).toBeVisible();
});

test('finishing a unit marks it done and opens the next (zh)', async ({ page }) => {
  await onboard(page, 'zh');
  await playUnit(page, 'zh', 'a1-u1');
  await page.getByRole('link', { name: '回到小镇' }).click();

  const units = page.getByRole('list', { name: '单元' }).getByRole('listitem');
  await expect(units.nth(0).getByText('已完成')).toBeVisible();
  await expect(units.nth(1).getByRole('link', { name: /开始/ })).toBeVisible();
});

test('walking up to the plaza and pressing Space starts unit 1', async ({ page }) => {
  await onboard(page, 'en');
  await page.goto('/#/region/a1');
  await page.locator('.town-canvas[data-ready="true"]').waitFor({ timeout: 20_000 });
  await page.locator('canvas').click({ position: { x: 5, y: 5 } });
  await page.waitForFunction(() => Boolean((window as unknown as { __town?: unknown }).__town));
  await page.evaluate(() => (window as unknown as { __town: { walkToDoor: (id: string) => void } }).__town.walkToDoor('a1-u1'));
  await expect(page.getByText('Press Space to go into La plaza')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(page.getByRole('heading', { name: '¡Hola!', level: 1 })).toBeVisible();
});

test('clicking something in town shows its Spanish name and meaning', async ({ page }) => {
  await onboard(page, 'zh');
  await page.goto('/#/region/a1');
  await page.locator('.town-canvas[data-ready="true"]').waitFor({ timeout: 20_000 });
  const canvas = page.locator('canvas');
  const box = (await canvas.boundingBox())!;
  // The cat sits at (250, 330) on the 960×600 town map.
  await canvas.click({ position: { x: (250 / 960) * box.width, y: (330 / 600) * box.height } });
  await expect(page.getByRole('status').filter({ hasText: 'el gato · 猫' })).toBeVisible();
});

test('pressing Space in town away from a door does not scroll the page', async ({ page }) => {
  await onboard(page, 'en');
  await page.goto('/#/region/a1');
  await page.locator('.town-canvas[data-ready="true"]').waitFor({ timeout: 20_000 });
  await page.evaluate(() => {
    window.scrollTo(0, 0);
    (document.querySelector('.town-canvas') as HTMLElement).focus({ preventScroll: true });
  });
  const canScroll = await page.evaluate(() => document.documentElement.scrollHeight > window.innerHeight);
  expect(canScroll).toBe(true);

  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
