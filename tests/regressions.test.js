const { test } = require("node:test");
const assert = require("node:assert/strict");
const { setup, play, click } = require("./helpers");
const { save } = require("./arsenal");

setup();

test("an upgraded Iron Immobilizer does not freeze the game", async (t) => {
  const sv = save({ mode: "normal", wave: 3 });
  sv.tw = [{ id: 0, type: "immobilizer", x: 500, y: 100, lvl: 1, path: "power", cd: 0, ang: 0, flash: 0, spent: 5000, owner: 0 }];
  const { page, errors } = await play(t, { storage: { "cookie-crusade-save": sv } });
  await click(page, "#cont");
  await click(page, "#go");
  await page.clock.runFor(2000);
  assert.deepEqual(errors, []);
});
