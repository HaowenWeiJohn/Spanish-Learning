import { expect, test } from '@playwright/test';
import { answerCorrectly, finishLearn, finishMission, finishPractice, L, onboard, playUnit, type UiLang } from './helpers';

for (const lang of ['en', 'zh'] as UiLang[]) {
  test(`plays unit 1 from Learn to Grow (${lang})`, async ({ page }) => {
    const t = L[lang];
    await onboard(page, lang, 'Hao');

    // Unit 2 starts locked.
    await page.goto('/#/unit/a1-u2');
    await expect(page.getByText(t.locked)).toBeVisible();

    await page.goto('/#/unit/a1-u1');
    await expect(page.getByRole('heading', { name: '¡Hola!', level: 1 })).toBeVisible();
    await finishLearn(page, lang);

    // A wrong answer shows the right one and promises the item comes back.
    await page.locator('[data-correct="false"]').first().click();
    await expect(page.getByText(t.wrong)).toBeVisible();
    await page.getByRole('button', { name: t.continue }).click();
    await answerCorrectly(page, lang);
    await finishPractice(page, lang);

    // Mission: a wrong reply gets a hint, then the right one moves on.
    await page.locator('[data-reply][data-correct="false"]').first().click();
    await expect(page.getByText(t.tryAgain)).toBeVisible();
    await page.locator('[data-reply][data-correct="true"]').first().click();
    await expect(page.locator('[data-reply]', { hasText: 'Me llamo Hao.' })).toBeVisible();
    await finishMission(page, lang);

    await expect(page.getByRole('heading', { name: t.complete })).toBeVisible();
    await expect(page.getByText(t.planted(11))).toBeVisible();

    // After a reload, unit 2 is open.
    await page.reload();
    await page.goto('/#/unit/a1-u2');
    await expect(page.getByRole('heading', { name: 'En el café', level: 1 })).toBeVisible();
    await expect(page.getByText(t.locked)).toHaveCount(0);
  });
}

test('reloading in the middle of a unit starts it again cleanly', async ({ page }) => {
  await onboard(page, 'en');
  await page.goto('/#/unit/a1-u1');
  await finishLearn(page, 'en');
  await answerCorrectly(page, 'en');
  await page.reload();
  await expect(page.getByRole('heading', { name: '¡Hola!', level: 1 })).toBeVisible();
  await expect(page.locator('[data-step="learn"][aria-current="step"]')).toHaveCount(1);
  await finishLearn(page, 'en');
  await finishPractice(page, 'en');
  await finishMission(page, 'en');
  await expect(page.getByRole('heading', { name: 'Unit complete' })).toBeVisible();
});

test('all three A1 units can be played in order', async ({ page }) => {
  await onboard(page, 'zh');
  for (const id of ['a1-u1', 'a1-u2', 'a1-u3']) await playUnit(page, 'zh', id);
  await page.goto('/#/map');
  await expect(page.getByText('已完成 3/3 个单元')).toBeVisible();
});
