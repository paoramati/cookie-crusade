const { test } = require("node:test");
const assert = require("node:assert/strict");
const { setup, play, click, golden } = require("./helpers");
const { save } = require("./arsenal");

setup();

const VETERAN = {
  "cookie-stats": { kills: 90000, bossKills: 60, odysseys: 3, played: { kitchen: 1 }, announced: {}, bank: 250000, done: {}, skills: {}, treeV2: 1, mats: { iron: 9, copper: 9, star: 3, void: 3 }, forge: {}, seen: { red: 1, boss: 1 }, combos: {} },
  "cookie-leaderboard": { "normal|kitchen": 33, "normal|volcano": 12, "hard|kitchen": 7 },
};

test("a returning player sees their bank, unlocks, scores and saved game", async (t) => {
  const { page, errors } = await play(t, { storage: { ...VETERAN, "cookie-crusade-save": save({ mode: "hard", wave: 12 }) } });
  await golden("veteran-home", page);
  await click(page, "#hplay");
  for (let i = 0; i < 5; i++) {
    await golden("veteran-maps-" + i, page);
    await click(page, '#maps [data-pg="1"]');
  }
  await click(page, "#pickback");
  await click(page, "#cont");
  await golden("veteran-continued", page);
  await page.reload();
  await page.clock.runFor(200);
  await golden("veteran-reloaded", page);
  assert.deepEqual(errors, []);
});

test("menu pages", async (t) => {
  const { page, errors } = await play(t, { storage: VETERAN });
  for (const id of ["#hhow", "#hbook", "#hpedia", "#hquests"]) {
    await click(page, id);
    await golden("page-" + id.slice(1), page);
    await click(page, "dialog[open] [data-closepage]");
  }
  await click(page, "#htree");
  await golden("tree", page);
  await page.locator("#treesvg .tnode.avail").first().click();
  await click(page, "#treeinfo button");
  await golden("tree-bought", page);
  await click(page, "#treeclose");
  for (const id of ["#hups", "#hforge"]) {
    if (!(await page.locator(id).isVisible())) continue;
    await click(page, id);
    await golden(id.slice(1), page);
    await click(page, "dialog[open] button >> nth=1");
    await golden(id.slice(1) + "-clicked", page);
    await page.keyboard.press("Escape");
    await page.clock.runFor(100);
  }
  assert.deepEqual(errors, []);
});

test("clearing wave 30 pays the cookie bank and records the score", async (t) => {
  const { page, errors } = await play(t, { storage: { "cookie-crusade-save": save({ mode: "normal", wave: 29, level: 4, only: ["annihilator", "godthunder", "antarctica", "wheatfarm", "megablender", "thunder", "bomber"] }) } });
  await click(page, "#cont");
  await click(page, "#go");
  for (let i = 0; i < 20; i++) {
    await page.clock.runFor(5000);
    if (await page.locator("#msg").isVisible()) break;
  }
  await golden("won-wave-30", page);
  assert.ok((await page.evaluate(() => JSON.parse(localStorage.getItem("cookie-stats")).bank)) > 0, "bank should be paid");
  assert.deepEqual(errors, []);
});
