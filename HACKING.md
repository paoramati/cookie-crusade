# Working on Cookie Crusade

The game is TypeScript, built with Vite. You need Node 22 or newer. Run `npm install` once.

## The loop

1. In the project folder, run `node dev.js`
2. Open http://localhost:5173
3. Edit a file in `src/` and save. The page reloads by itself.
4. If you make a mistake, a red box appears at the bottom of the game with the error.

## Good things to change first

Search `src/` for `TWEAK ME`. The three easiest:

- **Gummies** (`ET`, in `src/data/gummies.ts`): speed, toughness, coins, how many cookies they steal.
- **Gadgets** (`TT`, in `src/data/gadgets.ts`): cost, range, fire rate, damage. Copy one to invent a new gadget.
- **Waves** (`makeWave`, in `src/sim/waves.ts`): what shows up and when.

Change one number, save, and watch what happens. Pause with the speed button set to 3x to test late waves quickly.

## Where things are

| Folder | What is in it |
|---|---|
| `src/data/` | numbers and names: gadgets, gummies, maps, modes, upgrades |
| `src/sim/` | how the game plays |
| `src/render/` | drawing |
| `src/ui/` | menus, buttons, pointer and keyboard |
| `src/net/` | online co-op |
| `src/storage/`, `src/progress/` | saved games, cookie bank, quests, skills, forge |
| `src/core/`, `src/audio/`, `src/app/` | canvas setup, sounds, the main loop and app install |
| `src/types.ts` | what a gadget, gummy, game and so on look like |

`src/game.ts` lists every module in start-up order. Modules import from it, not from each other, so
add a new file to that list. A variable that more than one module changes goes on `shared`
(`src/state.ts`), because an imported variable is read-only.

## Checks

```sh
node check.js          # type check
npm test               # build, then every browser test (npx playwright install chromium, once)
npm run test:ci        # build, then the quick ones GitHub runs on each pull request
```

When reorganising code without meaning to change how the game plays, record what it does first and
compare afterwards. This includes screen pixels, so use the same computer for both:

```sh
npm run golden:record    # before
npm run golden:compare   # after
```

On a busy computer a screen can occasionally differ by itself. Rerun before blaming the code.

## Sharing a change

Try things on a branch so the public link stays playable. (If you are working with Claude, just say "share this with dad" and it does these steps for you.)

```sh
git checkout -b my-changes
git add -A
git commit -m "What I changed"
git push -u origin my-changes
```

When it works, merge it to `main` through a pull request. GitHub builds the game and publishes it to
https://paoramati.github.io/cookie-crusade/ a few minutes later.

## Working from a tablet

There is a setup that keeps Claude and the live-reload page on a small always-on cloud machine, so the same loop works from a tablet anywhere. See [box/README.md](box/README.md). Day to day nothing changes: ask Claude for a change and the page reloads by itself.
