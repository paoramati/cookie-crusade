const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const { setup, play, click, golden } = require("./helpers");

setup();

const MAPS = ["kitchen", "freezer", "volcano", "candy", "space", "honey", "cheese", "beach", "circus", "ginger", "cupcake", "soda", "pizza", "haunted", "arena", "galaxy", "rainbow", "blackhole", "island", "meadow", "bubblebath", "pancake", "zigzagridge", "chili", "glacier", "desert", "sharkbay", "mushroom", "bonezone", "lightninglane", "magmacore", "nightmare"];

describe("every map", { concurrency: 4 }, () => {
  for (const map of MAPS) {
    test(map, async (t) => {
      const { page, errors } = await play(t, { query: "?unlockall" });
      await click(page, "#hplay");
      const button = page.locator(`#maps button[data-map="${map}"]`);
      for (let i = 0; i < 5 && !(await button.count()); i++) await click(page, '#maps [data-pg="1"]');
      await button.click();
      await click(page, "#mb");
      await click(page, "#go");
      await page.clock.runFor(6000);
      await golden("map-" + map, page);
      assert.deepEqual(errors, []);
    });
  }
});
