import { expect, type Page } from '@playwright/test';

export type UiLang = 'en' | 'zh';

export const L = {
  en: {
    langButton: 'English',
    nameLabel: 'What should people in the game call you?',
    start: 'Start my journey',
    journey: 'Your journey',
    next: 'Next',
    startPractice: 'Start practice',
    check: 'Check',
    continue: 'Continue',
    wrong: 'Not quite. The answer is:',
    tryAgain: 'Try another reply.',
    missionDone: 'Mission complete!',
    finish: 'Finish',
    complete: 'Unit complete',
    planted: (n: number) => `${n} words added to your garden`,
    locked: 'Finish the unit before it to unlock',
  },
  zh: {
    langButton: '简体中文',
    nameLabel: '游戏里的人怎么称呼你？',
    start: '开始我的旅程',
    journey: '你的旅程',
    next: '下一步',
    startPractice: '开始练习',
    check: '检查',
    continue: '继续',
    wrong: '不太对。正确答案是：',
    tryAgain: '换一个回答试试。',
    missionDone: '任务完成！',
    finish: '完成',
    complete: '单元完成',
    planted: (n: number) => `${n} 个词已种进你的菜园`,
    locked: '完成上一单元后解锁',
  },
} as const;

export async function onboard(page: Page, lang: UiLang, name = 'Hao'): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: L[lang].langButton }).click();
  await page.getByLabel(L[lang].nameLabel).fill(name);
  await page.getByRole('button', { name: L[lang].start }).click();
  await expect(page.getByRole('heading', { name: L[lang].journey })).toBeVisible();
}

/** Reads through every Learn card and opens Practice. */
export async function finishLearn(page: Page, lang: UiLang): Promise<void> {
  const t = L[lang];
  while (!(await page.getByRole('button', { name: t.startPractice }).isVisible())) {
    await page.getByRole('button', { name: t.next }).click();
  }
  await page.getByRole('button', { name: t.startPractice }).click();
}

/** Answers the current practice item correctly, using the test-only markers. */
export async function answerCorrectly(page: Page, lang: UiLang): Promise<void> {
  const t = L[lang];
  const tiles = page.locator('[data-order]');
  if ((await tiles.count()) > 0) {
    const orders = await tiles.evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-order'))));
    const wanted = orders.filter((o) => o >= 0).sort((a, b) => a - b);
    for (const o of wanted) await page.locator(`[data-order="${o}"]`).first().click();
    await page.getByRole('button', { name: t.check }).click();
  } else {
    await page.locator('[data-correct="true"]').first().click();
  }
  await expect(page.getByText(t.wrong)).toHaveCount(0);
  await page.getByRole('button', { name: t.continue }).click();
}

/** Answers practice items until the mission begins. */
export async function finishPractice(page: Page, lang: UiLang): Promise<void> {
  for (let guard = 0; guard < 40; guard++) {
    if (await page.locator('[data-step="mission"][aria-current="step"]').count()) return;
    await answerCorrectly(page, lang);
  }
  throw new Error('practice never ended');
}

/** Picks accepted replies until the mission is done, then presses Finish. */
export async function finishMission(page: Page, lang: UiLang): Promise<void> {
  const t = L[lang];
  for (let guard = 0; guard < 20; guard++) {
    if (await page.getByText(t.missionDone).isVisible()) break;
    await page.locator('[data-reply][data-correct="true"]').first().click();
  }
  await expect(page.getByText(t.missionDone)).toBeVisible();
  await page.getByRole('button', { name: t.finish }).click();
}

export async function playUnit(page: Page, lang: UiLang, unitId: string): Promise<void> {
  await page.goto(`/#/unit/${unitId}`);
  await finishLearn(page, lang);
  await finishPractice(page, lang);
  await finishMission(page, lang);
  await expect(page.getByRole('heading', { name: L[lang].complete })).toBeVisible();
}
