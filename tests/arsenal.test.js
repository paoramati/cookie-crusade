const { test, describe } = require("node:test");
const assert = require("node:assert/strict");
const { setup, play, click, golden } = require("./helpers");
const { save } = require("./arsenal");

setup();

async function carryOn(t, sv) {
  const game = await play(t, { storage: { "cookie-crusade-save": sv } });
  await click(game.page, "#cont");
  return game;
}

// Answers the shops that pause a game, so the wave keeps going.
async function runFor(page, ms) {
  for (let done = 0; done < ms; done += 1000) {
    await page.clock.runFor(1000);
    for (const id of ["#modshop", "#badpick"]) {
      if (await page.locator(id + "[open]").count()) await click(page, id + " button >> nth=0");
    }
  }
}

describe("every gadget", { concurrency: 4 }, () => {
  for (const [name, options] of [
    ["normal-first-path", { mode: "normal", wave: 29 }],
    ["hard-second-path", { mode: "hard", wave: 19, pick: 1 }],
    ["super-tier-five", { mode: "super", wave: 49, level: 5 }],
    ["super-odysseys", { mode: "super", wave: 39, pick: 1, level: 4, odysseys: [["fire", "iceshooter"], ["thunder", "thunder"], ["vortex", "factory"], ["plasma", "donut"], ["piggy", "megatoast"], ["blizzard", "goldzap"]] }],
    ["bossrush", { mode: "bossrush", wave: 9, level: 1 }],
    ["impossible", { mode: "impossible", wave: 14, pick: 1, level: 2 }],
    ["bad-modifiers", { mode: "bad", wave: 11, level: 0 }],
  ]) {
    test(name, async (t) => {
      const { page, errors } = await carryOn(t, save(options));
      await golden(name + "-loaded", page);
      await click(page, "#go");
      await runFor(page, 6000);
      await golden(name + "-fought", page);
      await click(page, "#milk");
      await runFor(page, 6000);
      await golden(name + "-after", page);
      assert.deepEqual(errors, []);
    });
  }

  test("every gummy can be spawned in the sandbox", async (t) => {
    const { page, errors } = await carryOn(t, save({ mode: "sandbox", wave: 5, level: 1 }));
    const gummies = await page.locator("#spawnsel option").evaluateAll((o) => o.map((x) => x.value));
    for (const g of gummies) {
      await page.locator("#spawnsel").selectOption(g);
      await click(page, "#spawnbtn");
    }
    await page.clock.runFor(4000);
    await golden("sandbox-all-gummies", page);
    assert.deepEqual(errors, []);
  });
});

test("gadget popups, upgrades and the full menu", async (t) => {
  const { page, errors } = await carryOn(t, save({ mode: "super", wave: 45, level: 2 }));
  const board = await page.locator("#cv").boundingBox();
  for (const i of [0, 2, 4, 5, 9, 10, 18, 33, 41, 42, 44, 45]) {
    const x = board.x + (board.width * (60 + (i % 12) * 75)) / 960;
    const y = board.y + (board.height * (70 + Math.floor(i / 12) * 62)) / 600;
    await page.mouse.click(x, y);
    await page.clock.runFor(100);
    await golden("popup-" + i, page);
    const up = page.locator("#info button[id^=up-]:enabled").first();
    if (await up.isVisible()) await up.click();
    await page.mouse.dblclick(x, y);
    await page.clock.runFor(100);
    await golden("menu-" + i, page);
    await page.keyboard.press("Escape");
    await page.clock.runFor(100);
    await page.keyboard.press("Escape");
  }
  assert.deepEqual(errors, []);
});
