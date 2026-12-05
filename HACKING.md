# Working on Cookie Crusade

The whole game is `index.html`. There is nothing to install except Node.

## The loop

1. In the project folder, run `node dev.js`
2. Open http://localhost:5173
3. Edit `index.html` and save. The page reloads by itself.
4. If you make a mistake, a red box appears at the bottom of the game with the error and the line number. The terminal shows the same thing.

No Node? Double-click `index.html` and press F5 after each save. You won't get the red error box, but press F12 and open Console to see errors.

## Good things to change first

Search `index.html` for `TWEAK ME`. There are three spots:

- **Gummies** (`ET`): speed, toughness, coins, how many cookies they steal.
- **Gadgets** (`TT`): cost, range, fire rate, damage. Copy one to invent a new gadget.
- **Waves** (`makeWave`): what shows up and when.

Change one number, save, and watch what happens. Pause with the speed button set to 3x to test late waves quickly.

## Code validation and formatting

Run the syntax check after every code edit:

```sh
npm run check
```

Coding agents must run this check after every change and before finishing. Claude Code also runs it automatically after each Edit/Write operation via a project hook. GitHub Actions runs it on every push and pull request.

Do not run formatters or organize imports across `index.html`. It is intentionally maintained as a single hand-edited file; unrelated formatting churn makes reviews difficult. The workspace disables VS Code format-on-save for HTML.

## Sharing a change

Try things on a branch so the public link stays playable. (If you are working with Claude, just say "share this with dad" and it does these steps for you.)

```sh
git checkout -b my-changes
git add -A
git commit -m "What I changed"
git push -u origin my-changes
```

When it works, merge it to `main`. The public game at https://paoramati.github.io/cookie-crusade/ updates a minute or two after `main` changes.

Every push runs the syntax check (`npm run check`) and the Playwright smoke suite. A red cross on GitHub means a check failed; run the matching command locally to find the cause.

## Automated browser checks

The game still runs directly from `index.html` with no build step or runtime dependencies. The Playwright suite is development-only and opens that file through `file://`.

Install the test dependency and Chromium once:

```sh
npm install
npx playwright install chromium
```

Run the smoke tests with:

```sh
npm run test:smoke
```

The suite checks startup, mouse placement and invalid placement, gadget upgrade/sell, wave startup, touch drag-and-drop in portrait and landscape, off-board drops, and the desktop layout.
