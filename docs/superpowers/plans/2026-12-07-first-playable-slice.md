# First Playable Slice Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A browser game where a total beginner picks English or 中文, walks the A1 town, plays three units (learn, practice, mission, grow) and reviews words in an FSRS garden, all saved on the device.

**Architecture:**
- A Vite + React app in `game/`.
- Pure TypeScript engine modules (exercises, missions, review, progress) with unit tests.
- YAML course content validated by Zod.
- Dexie for saving progress.
- A Phaser 4 scene for the walkable town, mounted inside a React screen.
- No server.

**Tech Stack:** Vite 8, React 19, TypeScript 5 (strict), Phaser 4.2, i18next 27 + react-i18next, ts-fsrs 6, Dexie 4, Zod 4, yaml 2, Vitest 5 (+ fake-indexeddb, Testing Library), Playwright 1.65.

**Spec:** `docs/superpowers/specs/2026-12-07-spanish-journey-design.md`

## Global Constraints

- All code lives in `game/`. Run commands from `game/`.
- TypeScript `strict: true`. No `any` in engine modules.
- Support languages are exactly `'en' | 'zh'`. Every learner-facing text has both. Tests enforce this for content and for interface strings.
- No network calls at runtime except loading fonts bundled by Vite. No API keys.
- Interface copy uses sentence case and plain verbs; button text says what happens.
- Colors: cobalto #1D4FA0, azafrán #E9A100, buganvilla #B8235A, olivo #4F7A2E, tinta #1A2230, cal #F2F4F7.
- Fonts: Alegreya (headings), Alegreya Sans (text), via @fontsource.
- Answer checks ignore case, surrounding whitespace and the punctuation `¡!¿?.,;:`, but keep accents (`hablo` ≠ `habló`).

## Review Focus

1. **No speech voice available** (Firefox on some systems, headless): audio buttons must not throw. They show as unavailable, and the lesson still works. Test owner: Task 6.
2. **Player name empty, all spaces, or very long:** fall back to "Alex", trim, and cap at 20 characters before putting it in dialogue. Test owner: Task 3.
3. **Reload in the middle of a unit:** finished units and review cards survive. The half-done unit restarts from Learn with no broken state. Test owner: Task 5 (storage round trip) + Task 8 (e2e reload).
4. **Content typo**, such as a practice item pointing at a missing word, a mission reply pointing at a missing node, or a missing `zh` text: this must fail the test suite, not the player. Test owner: Task 2.
5. **Streak across midnight and time zones:** days are local calendar dates (`YYYY-MM-DD`). Practicing today and yesterday gives 2; a skipped day resets to 1. Test owner: Task 4.

---

### Task 1: Scaffold the app

**Files:**
- Create: `game/package.json`, `game/tsconfig.json`, `game/vite.config.ts`, `game/index.html`, `game/playwright.config.ts`
- Create: `game/src/main.tsx`, `game/src/App.tsx`, `game/src/styles.css`
- Test: `game/src/App.test.tsx`

**Produces:**
- npm scripts `dev`, `build`, `test` (vitest run), `e2e` (playwright test) and `typecheck` (tsc --noEmit).
- CSS custom properties `--cobalto --azafran --buganvilla --olivo --tinta --cal`.

- [ ] Write `App.test.tsx`: it renders `<App/>` and expects the heading "De cero a experto".
- [ ] Run `npm test` and confirm it fails because there's no App.
- [ ] Add the minimal App, the styles and the configs. Vitest uses jsdom. Playwright's webServer runs `npm run dev -- --port 5199` with env `VITE_E2E=1`.
- [ ] Run `npm test` and `npm run typecheck` and confirm both pass.

### Task 2: Course content, schema and loader

**Files:**
- Create: `game/src/content/schema.ts`, `game/src/content/loader.ts`
- Create: `game/src/content/regions.yaml`, `game/src/content/a1/u1-hola.yaml`, `game/src/content/a1/u2-cafe.yaml`, `game/src/content/a1/u3-hablar.yaml`
- Test: `game/src/content/content.test.ts`

**Produces:**
- `type Lang = 'en' | 'zh'` and `type Localized = { en: string; zh: string }`.
- Types: `VocabItem {id, es, en, zh}`, `LearnCard {id, title: Localized, body: Localized, tip: Localized, examples?: {es, en, zh}[]}`.
- `PracticeItem`, a union discriminated by `type`:
  - `'choose-meaning' {vocab}`
  - `'listen-pick' {vocab}`
  - `'build-sentence' {es, en, zh, distractors: string[]}`
  - `'fill-blank' {before, after, answer, options: string[], en, zh}`
- `Mission {title: Localized, npc: {name, role: Localized}, scene: 'plaza'|'cafe'|'school', start: string, nodes: Record<string, MissionNode>}`.
- `MissionNode {npc: {es, en, zh}, replies?: Reply[]}` and `Reply {es, next?: string, feedback?: Localized}`. A reply with `next` is accepted; a reply with `feedback` is rejected with a hint. A node without `replies` ends the mission.
- `Unit {id, region, order, place: 'plaza'|'cafe'|'school', title: {es, en, zh}, learn, vocab, practice, mission}`.
- `Region {id: 'a1'|'a2'|'b1'|'b2'|'c1'|'c2', place, can: Localized, accent: Localized, open: boolean}`.
- `getRegions(): Region[]`, `getUnits(regionId): Unit[]` (sorted by order), `getUnit(id): Unit | undefined`.

- [ ] Write tests:
  - Every unit parses.
  - Every practice `vocab` id exists in that unit.
  - Every `fill-blank` `answer` is in its `options`.
  - Every mission `next` names an existing node.
  - The end node can be reached from `start`.
  - Every node with replies has at least one accepted reply.
  - Every `Localized` has non-empty `en` and `zh`.
  - `getUnits('a1')` returns ids `['a1-u1','a1-u2','a1-u3']`.
- [ ] Run and confirm the tests fail.
- [ ] Write the schema (Zod), the loader (`import.meta.glob('./**/*.yaml', {query:'?raw', import:'default', eager:true})` plus `yaml.parse`) and the content described in the spec.
- [ ] Run and confirm the tests pass.

### Task 3: Text helpers and exercises

**Files:**
- Create: `game/src/engine/text.ts`, `game/src/engine/exercises.ts`
- Test: `game/src/engine/text.test.ts`, `game/src/engine/exercises.test.ts`

**Consumes:** the Unit, PracticeItem and Lang types from Task 2.

**Produces:**
- `normalize(s: string): string`: lowercase, trim, strip `¡!¿?.,;:`, collapse spaces.
- `cleanName(raw: string | undefined): string`: trim, cap at 20 characters, `'Alex'` when empty.
- `fillName(s: string, name: string): string`: replaces `{name}`.
- `Exercise`, a union, each member with a `kind` and `answer: string`:
  - `{kind:'choose-meaning', prompt: string /*es*/, options: string[] /*lang*/}`
  - `{kind:'listen-pick', audio: string /*es*/, options: string[] /*es*/}`
  - `{kind:'build-sentence', prompt: string /*lang*/, tiles: string[]}`
  - `{kind:'fill-blank', before, after, gloss: string, options: string[]}`
- `buildExercise(item: PracticeItem, unit: Unit, lang: Lang, rng: () => number): Exercise`. Choice options hold the answer plus up to 3 distractors from the unit's vocab, shuffled with `rng`.
- `isCorrect(ex: Exercise, response: string): boolean`. Responses are compared with `normalize`.

- [ ] Write tests:
  - `normalize('¡Hola!') === 'hola'`
  - `normalize('Habló') !== normalize('hablo')`
  - `cleanName('   ') === 'Alex'`
  - `cleanName('x'.repeat(30)).length === 20`
  - A choose-meaning exercise for `hola` in zh has `answer '你好'` and 4 unique options containing it.
  - Build-sentence tiles contain every answer word plus the distractors.
  - `isCorrect(buildSentence, 'me llamo ana')` is true for answer `'Me llamo Ana.'`.
- [ ] Run and confirm the tests fail. Implement. Run and confirm they pass.

### Task 4: Missions, review scheduling and progress

**Files:**
- Create: `game/src/engine/mission.ts`, `game/src/engine/review.ts`, `game/src/engine/progress.ts`
- Test: `mission.test.ts`, `review.test.ts`, `progress.test.ts` (same folder)

**Produces:**
- `MissionState {nodeId: string, firstTry: number, answered: number, done: boolean}`.
- `startMission(m: Mission): MissionState`.
- `chooseReply(m, s, replyIndex): {state: MissionState, outcome: 'advance'|'retry'|'complete', feedback?: Localized}`. `firstTry` counts nodes answered right on the first attempt.
- `ReviewCard {itemId: string, unitId: string, card: Card /*ts-fsrs*/}`.
- `newReviewCard(itemId, unitId, now: Date): ReviewCard` and `rate(rc, rating: 'again'|'hard'|'good'|'easy', now): ReviewCard`.
- `isDue(rc, now): boolean`.
- `plantStage(rc, now): 'seed'|'sprout'|'tree'|'thirsty'`:
  - `'thirsty'` if the card is due and has been reviewed before.
  - `'seed'` if it has never been reviewed.
  - `'tree'` if its stability is at least 21 days.
  - `'sprout'` otherwise.
- `localDay(d: Date): string` (YYYY-MM-DD) and `streak(days: string[], today: string): number`.
- `isUnitUnlocked(units: Unit[], doneIds: Set<string>, unitId): boolean`. The first unit is always unlocked; any other unit unlocks once the one before it is done.

- [ ] Write tests:
  - A wrong reply gives `'retry'` with feedback, and `firstTry` doesn't count that node.
  - The u2 café mission completes along the path "Un café con leche…".
  - A new card is a `seed` and due now.
  - After `rate(good)`, the card isn't due one minute later.
  - `streak(['2026-12-06','2026-12-07'],'2026-12-07') === 2`
  - `streak(['2026-12-05','2026-12-07'],'2026-12-07') === 1`
  - `streak([], …) === 0`
  - Unit 2 is locked until unit 1 is done.
- [ ] Run and confirm the tests fail. Implement (ts-fsrs `fsrs()`, `createEmptyCard`, `Rating`). Run and confirm they pass.

### Task 5: Saving on the device

**Files:**
- Create: `game/src/storage/db.ts`
- Test: `game/src/storage/db.test.ts` (uses `fake-indexeddb/auto`)

**Produces:**
- `Settings {lang: Lang, name: string, onboarded: boolean}`.
- `loadSettings(): Promise<Settings>`, which defaults to `{lang:'en', name:'Alex', onboarded:false}`, and `saveSettings(s)`.
- `completeUnit(unitId, firstTry: number, total: number, now)`, which also plants new review cards for the unit's vocab without duplicating existing ones.
- `doneUnitIds(): Promise<Set<string>>`.
- `allCards(): Promise<ReviewCard[]>` and `saveCard(rc)`.
- `markActive(now)` and `activeDays(): Promise<string[]>`.
- `resetAll()`.

- [ ] Write tests:
  - Settings round trip.
  - Completing u1 twice leaves exactly one card per u1 vocab item.
  - `markActive` on the same day twice stores one day.
- [ ] Run and confirm the tests fail. Implement with Dexie. Run and confirm they pass.

### Task 6: Interface text and audio

**Files:**
- Create: `game/src/i18n/index.ts`, `game/src/i18n/en.json`, `game/src/i18n/zh.json`, `game/src/audio/speak.ts`
- Test: `game/src/i18n/i18n.test.ts`, `game/src/audio/speak.test.ts`

**Produces:**
- `initI18n(lang: Lang)` and `setLang(lang)`.
- `canSpeak(): boolean`.
- `speakSpanish(text: string): void`. It prefers voices whose `lang` starts with `es-ES`, then `es`, and does nothing when speech is unavailable.

- [ ] Write tests:
  - The en and zh key sets are identical and no value is empty.
  - `speakSpanish` doesn't throw when `window.speechSynthesis` is undefined.
  - `canSpeak()` is false in that case.
- [ ] Run and confirm the tests fail. Implement. Run and confirm they pass.

### Task 7: App shell, onboarding, journey map, settings

**Files:**
- Create: `game/src/ui/router.ts`, `game/src/ui/GameContext.tsx`, `game/src/ui/TopBar.tsx`, `game/src/ui/SpeakButton.tsx`, `game/src/ui/screens/Onboarding.tsx`, `game/src/ui/screens/JourneyMap.tsx`, `game/src/ui/screens/Settings.tsx`
- Modify: `game/src/App.tsx`
- Test: `game/e2e/onboarding.spec.ts`

**Produces:**
- `useRoute(): Route` and `go(path)`, using hash routes:
  - `#/` (onboarding when not onboarded, otherwise the map)
  - `#/map`
  - `#/region/:id`
  - `#/unit/:id`
  - `#/garden`
  - `#/settings`
- `GameContext` provides settings, done ids, cards, streak and `refresh()`.

- [ ] Write the e2e test: on first visit, choose 中文 and type the name "Hao". The map shows "Pueblo de Sol" with A1 open and A2 marked 即将推出. Settings switches the interface to English.
- [ ] Run and confirm the test fails. Implement the screens with the look of the ideas page. Run and confirm the test passes.

### Task 8: Playing a unit

**Files:**
- Create: `game/src/ui/screens/UnitPlayer.tsx`, `game/src/ui/unit/LearnStep.tsx`, `PracticeStep.tsx`, `MissionStep.tsx`, `GrowStep.tsx`, `game/src/ui/unit/Scene.tsx`
- Test: `game/e2e/unit.spec.ts`

**Consumes:** Tasks 2 to 6.

- [ ] Write the e2e test, which runs in English and in 中文:
  - Play u1 from Learn to Grow.
  - Answer one practice item wrong and see the right answer shown, then go on.
  - In the mission, pick a wrong reply, see the hint, then the right one.
  - Grow says "words added to your garden".
  - After a reload, unit 2 is unlocked.
  - In `VITE_E2E` mode, correct options carry `data-correct="true"`.
- [ ] Run and confirm the test fails. Implement.
  - Practice runs the unit's items in order.
  - A wrong answer shows the correct one and the item comes back once at the end.
  - The mission scene is drawn with CSS per scene key.
- [ ] Run and confirm the test passes.

### Task 9: The review garden

**Files:**
- Create: `game/src/ui/screens/Garden.tsx`
- Test: `game/e2e/garden.spec.ts`

- [ ] Write the e2e test: after finishing u1, the garden shows N thirsty or new plants. Review one card: show the meaning, press Good, and the due count drops by 1.
- [ ] Run and confirm the test fails. Implement (plant grid, then a review session of due cards). Run and confirm the test passes.

### Task 10: The A1 town

**Files:**
- Create: `game/src/game/townMap.ts`, `game/src/game/TownScene.ts`, `game/src/game/TownCanvas.tsx`, `game/src/ui/screens/Region.tsx`
- Test: `game/src/game/townMap.test.ts`, `game/e2e/region.spec.ts`

**Produces:**
- `TOWN_A1 {width, height, buildings: {unitId, place, x, y, w, h, label: {es,en,zh}}[], props: {id, es, en, zh, x, y, kind}[]}`.
- `nearestBuilding(px, py, buildings, radius = 48)`.

- [ ] Write tests:
  - `nearestBuilding` returns the café when the player stands at its door, and null in the middle of an empty street.
  - Every A1 unit has exactly one building.
  - e2e: the region page shows a canvas and the unit list. Locked units are disabled. Clicking unit 1 opens it.
- [ ] Run and confirm the tests fail.
- [ ] Implement:
  - The Phaser scene uses shapes only.
  - Arrow keys, WASD or a click moves the player.
  - Space or Enter near a door calls `onEnter(unitId)` if that unit is unlocked.
  - Tapping a prop shows its Spanish name with the translation and speaks it.
- [ ] Run and confirm the tests pass.

### Task 11: Final check

- [ ] Run `npm run typecheck && npm test && npm run e2e && npm run build` and confirm everything passes.
- [ ] Take headless screenshots of the map, the town, a practice item and the garden in both languages, and review them.
- [ ] Update the root `README.md` with how to run the game.
