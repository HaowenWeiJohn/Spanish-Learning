# De cero a experto

A browser game for learning Spanish from zero toward expert, taught in English or 简体中文.

**Play it:** https://haowenweijohn.github.io/Spanish-Learning/

The game is a journey across the Spanish-speaking world, with one region per CEFR level (A1 to C2). This first version has the whole A1 region, Pueblo de Sol:

- **Onboarding:** pick your support language and the name characters will call you.
- **Journey map:** six regions. A1 is open and the rest are marked as coming later.
- **Walkable town:** move with the arrow keys, WASD or a click. Press Space at a door to start a unit. Click anything to hear its Spanish name.
- **Three units, four steps each:**
  - **Learn:** explanations and tips written for speakers of your language.
  - **Practice:** choose the meaning, listen and pick, build the sentence, fill the blank.
  - **Mission:** a conversation with a character.
  - **Grow:** the unit's new words are planted in your garden.
- **Review garden:** spaced repetition (FSRS) decides which words need review each day.

Progress is saved in your browser. There is no server or account yet.

## Run it

You need Node 22 or newer.

```bash
cd game
npm install
npm run dev
```

Then open the address Vite prints, usually http://localhost:5173.

## Test it

```bash
cd game
npm run typecheck   # TypeScript
npm test            # unit tests (Vitest)
npm run e2e         # browser tests (Playwright, uses your installed Microsoft Edge)
npm run build       # production build in game/dist
```

## Publishing

Every push to `main` runs `.github/workflows/deploy.yml`, which runs the unit tests, builds the game and publishes it to GitHub Pages. The production build expects to be served from `/Spanish-Learning/` (set in `game/vite.config.ts`). To try the production build locally, run `npm run build` and then `npx vite preview`, and open http://localhost:4173/Spanish-Learning/.

## Where things are

| Path | What it holds |
|---|---|
| `game/src/content/` | Course content as YAML (regions and units), with the Zod schema that checks it |
| `game/src/engine/` | Game rules: exercises, missions, review scheduling, streaks and unlocking |
| `game/src/storage/` | Saved progress (IndexedDB through Dexie) |
| `game/src/game/` | The walkable town (Phaser 4) |
| `game/src/ui/` | Screens and components (React) |
| `game/src/i18n/` | Interface text in English and Chinese |
| `game/e2e/` | Browser tests |
| `docs/superpowers/` | The design and the build plan |

## Adding a unit

Add a YAML file under `game/src/content/<region>/`, following the A1 units. Then run `npm test`. The tests reject any of these:

- a missing translation
- a practice item that names a word the unit doesn't have
- a mission reply that points to a step that doesn't exist
