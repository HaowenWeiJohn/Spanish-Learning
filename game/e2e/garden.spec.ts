import { expect, test } from '@playwright/test';
import { onboard, playUnit } from './helpers';

test('an empty garden explains how to plant words', async ({ page }) => {
  await onboard(page, 'zh');
  await page.goto('/#/garden');
  await expect(page.getByText('菜园还是空的。完成一个单元，种下你的第一批单词。')).toBeVisible();
});

test('reviewing a thirsty word waters it, and that sticks after a reload', async ({ page }) => {
  await onboard(page, 'en');
  await playUnit(page, 'en', 'a1-u1');
  await page.goto('/#/garden');

  await expect(page.getByText('11 words need water today')).toBeVisible();
  await expect(page.locator('[data-plant]')).toHaveCount(11);

  await page.getByRole('button', { name: 'Water them' }).click();
  await expect(page.getByText('11 left')).toBeVisible();
  await page.getByRole('button', { name: 'Show meaning' }).click();
  await page.getByRole('button', { name: 'Got it' }).click();
  await expect(page.getByText('10 left')).toBeVisible();

  await page.getByRole('button', { name: 'Back to the garden' }).click();
  await expect(page.getByText('10 words need water today')).toBeVisible();
  await page.reload();
  await expect(page.getByText('10 words need water today')).toBeVisible();
  await expect(page.locator('[data-plant="sprout"]')).toHaveCount(1);
});
