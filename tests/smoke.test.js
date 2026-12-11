const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { after, before, test } = require("node:test");
const { chromium } = require("playwright");

const GAME_URL = pathToFileURL(path.join(__dirname, "..", "index.html")).href;
let browser;

before(async () => {
  browser = await chromium.launch({
    headless: true,
    channel: process.env.CI ? "chrome" : undefined,
  });
});

after(async () => {
  await browser?.close();
});

async function openGame(options = {}) {
  const context = await browser.newContext({
    viewport: options.viewport || { width: 1280, height: 900 },
    isMobile: options.isMobile || false,
    hasTouch: options.hasTouch || false,
  });
  const page = await context.newPage();
  const errors = [];

  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });

  // External fonts are decorative and must not make a local-file smoke test
  // depend on network availability.
  await page.route("https://fonts.googleapis.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "text/css", body: "" }),
  );
  await page.route("https://fonts.gstatic.com/**", (route) =>
    route.fulfill({ status: 200, body: "" }),
  );

  await page.goto(GAME_URL);
  await page.locator("#msg").waitFor({ state: "visible" });
  if (options.isMobile) {
    await page.locator("#hplay").tap();
    await page.locator("#mb").tap();
  } else {
    await page.locator("#hplay").click();
    await page.locator("#mb").click();
  }
  await page.locator("#msg").waitFor({ state: "hidden" });
  await page.waitForFunction(
    () => document.querySelector("#coins")?.textContent === "450",
  );

  return { context, page, errors };
}

function assertNoBrowserErrors(errors) {
  assert.deepEqual(
    errors,
    [],
    "the page should not log console or runtime errors",
  );
}

async function waitForText(page, selector, expected) {
  await page.waitForFunction(
    ({ selector, expected }) =>
      document.querySelector(selector)?.textContent === expected,
    { selector, expected },
  );
}

async function clickBoard(page, logicalX, logicalY) {
  const board = await page.locator("#cv").boundingBox();
  assert.ok(board, "game canvas should have a layout box");
  await page.mouse.click(
    board.x + (board.width * logicalX) / 960,
    board.y + (board.height * logicalY) / 600,
  );
}

async function dragShopItem(page, context, destination) {
  const shopItem = await page
    .locator('#shop button[data-t="pepper"]')
    .boundingBox();
  const board = await page.locator("#cv").boundingBox();
  assert.ok(shopItem && board, "shop item and board should be visible");

  const start = {
    x: shopItem.x + shopItem.width / 2,
    y: shopItem.y + shopItem.height / 2,
  };
  const end =
    destination === "off-board"
      ? { x: 1, y: 1 }
      : {
          x: board.x + (board.width * 500) / 960,
          // The touch ghost is lifted 60 CSS pixels above the finger.
          y: board.y + (board.height * 300) / 600 + 60,
        };

  const cdp = await context.newCDPSession(page);
  const touch = (point) => ({
    id: 1,
    x: Math.round(point.x),
    y: Math.round(point.y),
    radiusX: 1,
    radiusY: 1,
    force: 1,
  });

  try {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [touch(start)],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [touch(end)],
    });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    await cdp.detach();
  }
}

test("loads cleanly, shows the intro, and dismisses it", async (t) => {
  const game = await openGame();
  t.after(() => game.context.close());

  assert.equal(
    await game.page.locator("#mt").textContent(),
    "Gummies incoming",
  );
  assert.equal(await game.page.locator("#msg").isVisible(), false);
  assert.equal(await game.page.locator("#coins").textContent(), "450");
  assertNoBrowserErrors(game.errors);
});

test("mouse placement spends coins and path placement is rejected", async (t) => {
  const game = await openGame();
  t.after(() => game.context.close());

  await game.page.locator('#shop button[data-t="pepper"]').click();
  await clickBoard(game.page, 500, 100);
  await waitForText(game.page, "#coins", "330");

  await game.page.locator('#shop button[data-t="pepper"]').click();
  await clickBoard(game.page, 210, 110);
  await game.page.waitForTimeout(150);
  assert.equal(await game.page.locator("#coins").textContent(), "330");
  assertNoBrowserErrors(game.errors);
});

test("a placed gadget can be upgraded and sold", async (t) => {
  const game = await openGame();
  t.after(() => game.context.close());

  await game.page.locator('#shop button[data-t="pepper"]').click();
  await clickBoard(game.page, 500, 100);
  await waitForText(game.page, "#coins", "330");

  await clickBoard(game.page, 500, 100);
  await game.page.locator("#info").waitFor({ state: "visible" });
  await game.page.locator("#up-power").click();
  await waitForText(game.page, "#coins", "240");

  await game.page.locator("#sell").click();
  await waitForText(game.page, "#coins", "387");
  assertNoBrowserErrors(game.errors);
});

test("starting a wave advances the counter without runtime errors", async (t) => {
  const game = await openGame();
  t.after(() => game.context.close());

  await game.page.locator("#go").click();
  await waitForText(game.page, "#wave", "1");
  await game.page.waitForTimeout(3000);
  assert.equal(await game.page.locator("#wave").textContent(), "1");
  assertNoBrowserErrors(game.errors);
});

for (const viewport of [
  { width: 390, height: 844, name: "portrait" },
  { width: 844, height: 390, name: "landscape" },
]) {
  test(`touch drag-drop places a gadget and layout fits in ${viewport.name}`, async (t) => {
    const game = await openGame({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: true,
      hasTouch: true,
    });
    t.after(() => game.context.close());

    await dragShopItem(game.page, game.context, "board");
    await waitForText(game.page, "#coins", "330");

    const layout = await game.page.evaluate(() => {
      const go = document.querySelector("#go").getBoundingClientRect();
      const controls = document.querySelector(".ctl").getBoundingClientRect();
      return {
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        documentWidth: document.documentElement.scrollWidth,
        go: { left: go.left, right: go.right, top: go.top, bottom: go.bottom },
        controls: {
          left: controls.left,
          right: controls.right,
          top: controls.top,
          bottom: controls.bottom,
        },
      };
    });

    assert.ok(
      layout.documentWidth <= layout.viewportWidth,
      "touch layout must not introduce horizontal scrolling",
    );
    if (viewport.name === "landscape") {
      for (const [name, rect] of [
        ["Start button", layout.go],
        ["Controls row", layout.controls],
      ]) {
        assert.ok(
          rect.left >= 0 && rect.right <= layout.viewportWidth,
          `${name} must fit horizontally`,
        );
        assert.ok(
          rect.top >= 0 && rect.bottom <= layout.viewportHeight,
          `${name} must not be clipped vertically`,
        );
      }
    }
    assertNoBrowserErrors(game.errors);
  });
}

test("dropping a touch drag outside the board does not spend coins", async (t) => {
  const game = await openGame({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  t.after(() => game.context.close());

  await dragShopItem(game.page, game.context, "off-board");
  await game.page.waitForTimeout(150);
  assert.equal(await game.page.locator("#coins").textContent(), "450");
  assertNoBrowserErrors(game.errors);
});

test("desktop keeps touch-only controls hidden and the shop at two columns", async (t) => {
  const game = await openGame();
  t.after(() => game.context.close());

  const layout = await game.page.evaluate(() => ({
    touchHint: getComputedStyle(document.querySelector(".hint.only-touch"))
      .display,
    shopColumns: getComputedStyle(document.querySelector("#shop"))
      .gridTemplateColumns.trim()
      .split(" ").length,
  }));
  assert.equal(layout.touchHint, "none");
  assert.equal(layout.shopColumns, 2);
  assertNoBrowserErrors(game.errors);
});
