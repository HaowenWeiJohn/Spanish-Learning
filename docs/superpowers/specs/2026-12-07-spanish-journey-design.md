# De cero a experto: Spanish learning game, design

Date: 2026-12-07
Status: user said "start building" after reviewing the ideas page; calls below marked *(my call)* were not confirmed.

## Intent

A game that takes someone who knows no Spanish to expert (CEFR A1 to C2). The player picks the language they learn in (English or Chinese at first). The user wants to learn Spanish themselves with it.

## Direction: The Journey *(my call; user's last click on the ideas page was The Living World)*

- The game is a journey across the Spanish-speaking world, one region per CEFR level:
  - A1 Pueblo de Sol (fictional Spanish town)
  - A2 Ciudad de México
  - B1 Buenos Aires
  - B2 Bogotá
  - C1 Madrid
  - C2 Salamanca
- Each region is a small walkable town. Its buildings are units, and you can tap objects in it to hear their Spanish names. This is the nod to The Living World.
- **A unit has four steps:**
  1. **Learn:** short explanation cards in the support language, with tips written for speakers of that language.
  2. **Practice:** mini-games.
  3. **Mission:** a scripted dialogue with a character, where you pick replies at A1.
  4. **Grow:** the unit's new words are added to the review garden.
- **Daily review garden:** spaced repetition with FSRS. Each word is a plant whose stage shows how well you know it.
- **The support language fades as levels rise.** At A1 most instructions are in the support language. By C1 the game is all Spanish.

## First version (this build)

A playable slice that runs entirely in the browser:

- Onboarding: pick a support language (English, 简体中文) and an optional player name, then start from zero.
- Journey map: six regions. A1 is open; the others show as coming later.
- A1 town (Phaser 4):
  - Walk with the arrow keys or WASD, or click to move.
  - Walk up to a building and press Space or Enter to start its unit.
  - Tap objects to hear their Spanish names.
  - A unit list next to the town does the same job for keyboard and screen-reader players.
- Three A1 units:
  1. ¡Hola! at the plaza, with Lucía.
  2. En el café, with Doña Carmen.
  3. Hablar at the school, with Mateo.
- Four practice types: choose the meaning, listen and pick, build the sentence, fill the blank.
- Garden review with FSRS ratings: Forgot, Hard, Good, Easy.
- Saved on the device: settings, finished units, review cards, days practiced (for the streak).
- Audio from the browser's built-in speech voices *(my call, standing in for Azure until the server exists)*.

### Not in this version

Server, accounts, AI conversation, pronunciation scoring, placement test, regions after A1, 繁體中文, app-store builds.

## Stack

- Vite 8, React 19, TypeScript (strict)
- Phaser 4.2 for the town
- i18next and react-i18next for interface text
- ts-fsrs 6 for review scheduling
- Dexie 4 (IndexedDB) for saved progress
- Zod 4 and yaml 2 for course content
- Vitest 5 for tests, plus Playwright 1.65 for end-to-end tests

Everything lives in `game/`.

## Content rules

- Course content is in YAML under `game/src/content/` and is validated by a Zod schema at load time and in tests.
- Every text a learner reads in their own language must exist in both `en` and `zh`.
- Spanish follows the Spain standard in A1, since Pueblo de Sol uses euros.
- Interface copy uses sentence case and plain verbs.

## Look

The design tokens from the ideas page:

- **Colors:** cobalto #1D4FA0, azafrán #E9A100, buganvilla #B8235A, olivo #4F7A2E, tinta #1A2230, cal #F2F4F7
- **Fonts:** Alegreya for headings and Alegreya Sans for text, self-hosted. Chinese falls back to the system fonts.
