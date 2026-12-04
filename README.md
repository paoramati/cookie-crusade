# Browser Game Template

A minimal, dependency-light browser game starter with keyboard, pointer and touch input, a canvas render loop, responsive layout, Playwright smoke tests and GitHub Actions CI.

## Turn this branch into a template repository

This scaffold currently lives on the `brandon/game-template` branch of the Cookie Crusade repository. To make it a standalone GitHub template:

1. Download the branch archive or clone this branch.
2. Create a new empty repository named `game-template` under your account.
3. Push this branch's contents to the new repository's default branch.
4. In the new repository, open **Settings → General** and enable **Template repository**.

The GitHub connection available for this session can create branches and commits, but cannot create a new repository or change its template setting.

## Start a new game

1. Create a repository from the template (once enabled).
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
