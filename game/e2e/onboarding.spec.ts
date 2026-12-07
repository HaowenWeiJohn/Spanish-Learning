import { expect, test } from '@playwright/test';

test('a new player picks Chinese, names themselves and sees the journey', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'De cero a experto' })).toBeVisible();

  await page.getByRole('button', { name: '简体中文' }).click();
  await page.getByLabel('游戏里的人怎么称呼你？').fill('Hao');
  await page.getByRole('button', { name: '开始我的旅程' }).click();

  await expect(page.getByRole('heading', { name: '你的旅程' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Pueblo de Sol' })).toBeVisible();
  await expect(page.getByRole('link', { name: '进入 Pueblo de Sol' })).toBeVisible();

  const mexico = page.getByRole('listitem').filter({ hasText: 'Ciudad de México' });
  await expect(mexico.getByText('即将推出')).toBeVisible();
  await expect(mexico.getByRole('link')).toHaveCount(0);
});

test('settings switch the language, and the choice survives a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: '简体中文' }).click();
  await page.getByRole('button', { name: '开始我的旅程' }).click();

  await page.getByRole('link', { name: '设置' }).click();
  await expect(page.getByLabel('名字')).toHaveValue('Alex');
  await page.getByRole('radio', { name: 'English' }).check();
  await page.getByRole('button', { name: '保存' }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.getByRole('link', { name: 'Journey' }).click();
  await expect(page.getByRole('heading', { name: 'Your journey' })).toBeVisible();
});
