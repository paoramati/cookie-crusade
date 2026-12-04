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

after(async () => browser?.close());

async function openGame(t) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  t.after(() => context.close());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await page.goto(GAME_URL);
  await page.locator("#game-canvas").waitFor();
  return { page, errors };
}

function assertClean(errors) {
  assert.deepEqual(errors, [], "browser should not report runtime or console errors");
}

test("loads the title screen without browser errors", async (t) => {
  const { page, errors } = await openGame(t);
  await assert.equal(await page.title(), "Browser Game");
  await assert.equal(await page.locator("#start-button").isEnabled(), true);
  assertClean(errors);
});

test("starts the game", async (t) => {
  const { page, errors } = await openGame(t);
  await page.locator("#start-button").click();
  await page.getByRole("status").getByText("Game running").waitFor();
  assert.equal(await page.locator("#start-button").isDisabled(), true);
  assertClean(errors);
});

test("pointer input updates the player position", async (t) => {
  const { page, errors } = await openGame(t);
  await page.locator("#start-button").click();
  const canvas = await page.locator("#game-canvas").boundingBox();
  assert.ok(canvas);
  await page.mouse.click(canvas.x + canvas.width * 0.25, canvas.y + canvas.height * 0.25);
  await page.waitForFunction(() => document.querySelector("#game-status").textContent.includes("200, 125"));
  assertClean(errors);
});

test("keyboard input moves the player", async (t) => {
  const { page, errors } = await openGame(t);
  await page.locator("#start-button").click();
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(() => {
    const match = document.querySelector("#game-status").textContent.match(/Position: (\d+), (\d+)/);
    return match && Number(match[1]) > 400;
  });
  await page.keyboard.up("ArrowRight");
  assertClean(errors);
});

test("touch input is accepted on a mobile viewport", async (t) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  t.after(() => context.close());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(GAME_URL);
  await page.locator("#start-button").tap();
  const canvas = await page.locator("#game-canvas").boundingBox();
  assert.ok(canvas);
  await page.touchscreen.tap(canvas.x + canvas.width * 0.75, canvas.y + canvas.height * 0.75);
  await page.waitForFunction(() => document.querySelector("#game-status").textContent.includes("600, 375"));
  assertClean(errors);
});

test("layout remains within a narrow viewport", async (t) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  t.after(() => context.close());
  const page = await context.newPage();
  await page.goto(GAME_URL);
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    document: document.documentElement.scrollWidth,
    canvas: document.querySelector("#game-canvas").getBoundingClientRect().width,
  }));
  assert.ok(dimensions.document <= dimensions.viewport, "page must not scroll horizontally");
  assert.ok(dimensions.canvas <= dimensions.viewport, "canvas must fit viewport");
});
