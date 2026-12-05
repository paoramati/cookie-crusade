# Agent instructions

- Read `HACKING.md` before changing the game.
- Preserve the existing formatting in `index.html`. Do not run Prettier, format-on-save, organize-imports, or whole-file rewrite tools against it. Keep diffs limited to the intended changes.
- After every code edit, run `npm run check`. Fix syntax errors before making further changes.
- Before finishing a task, run `npm run check` and, when dependencies are installed, `npm run test:smoke`.
- Keep the game in `index.html`; do not add runtime dependencies or a build step.
