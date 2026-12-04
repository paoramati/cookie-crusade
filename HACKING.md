# Development

## Runtime

The game is plain HTML, CSS and JavaScript. There is no bundler and no runtime dependency. Scripts are classic deferred scripts so the project can run directly from `file://`.

## Game loop

`src/main.js` owns the lifecycle and requestAnimationFrame loop. `src/game.js` owns state, update and rendering. `src/input.js` translates browser events into game actions.

Keep simulation state separate from DOM state. Avoid relying on frame timing for deterministic game rules; use the elapsed-time argument passed to update.

## Checks

```sh
npm run check
npm run test:smoke
```

The syntax check runs Node's parser over each source file. The Playwright suite checks startup, keyboard input, pointer input, touch input, resizing and absence of browser errors.

Browser tests should be deterministic: do not depend on remote APIs, external assets, random initial state or fixed sleep durations when an observable state can be awaited instead.
