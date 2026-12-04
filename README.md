# Browser Game Template

A minimal, dependency-light browser game starter with keyboard, pointer and touch input, a canvas render loop, responsive layout, Playwright smoke tests and GitHub Actions CI.

## Start a new game

1. Create a repository from this template (or import this branch into a new repository).
2. Rename the project in `package.json` and update the title and description in `index.html`.
3. Replace the example player and movement logic in `src/game.js`.
4. Extend `src/input.js` for your controls.
5. Add game-specific Playwright tests in `tests/smoke.test.js`.
6. Run the checks below and push your changes.

## Run locally

No build step or runtime dependencies are required. Open `index.html` directly, or serve the repository with any static file server.

For development checks:

```sh
npm install
npx playwright install chromium
npm run check
npm run test:smoke
```

The smoke suite runs Chromium headlessly and loads the local game via `file://`. CI uses the Chrome browser supplied by the GitHub Actions runner.

## Project layout

- `index.html`, `styles.css`: document and presentation.
- `src/game.js`: game state and rendering.
- `src/input.js`: keyboard and pointer input.
- `src/main.js`: lifecycle and animation loop.
- `tests/smoke.test.js`: browser-level regression guards.
- `.github/workflows/check.yml`: syntax and browser-test CI.

Keep the shared scaffold small. Put game-specific rules in the game implementation and game-specific assertions in the smoke suite.
