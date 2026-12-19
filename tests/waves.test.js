const { test } = require("node:test");
const assert = require("node:assert/strict");
const { setup, play, click, clickBoard, golden } = require("./helpers");

setup();

async function cook(t, options) {
  const game = await play(t, options);
  await click(game.page, "#hplay");
  await click(game.page, "#mb");
  return game;
}

test("gadgets pop gummies and earn coins over several waves", async (t) => {
  const { page, errors } = await cook(t);
  for (const [x, y] of [[500, 100], [500, 300], [320, 200]]) {
    await click(page, '#shop button[data-t="pepper"]');
    await clickBoard(page, x, y);
  }
  await click(page, "#go");
  await page.clock.runFor(30000);
  await golden("defended-wave-1", page);
  await click(page, "#auto");
  await click(page, "#spd");
  await page.clock.runFor(30000);
  await golden("defended-auto", page);
  assert.deepEqual(errors, []);
});

test("undefended gummies eat cookies", async (t) => {
  const { page, errors } = await cook(t);
  await click(page, "#auto");
  await click(page, "#go");
  await page.clock.runFor(45000);
  await golden("undefended", page);
  assert.deepEqual(errors, []);
});
