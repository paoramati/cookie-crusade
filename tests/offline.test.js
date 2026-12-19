const { test } = require("node:test");
const assert = require("node:assert/strict");
const { setup, newContext, url } = require("./helpers");

setup();

test("the installed game still works with no internet", async (t) => {
  const context = await newContext();
  t.after(() => context.close());
  await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
  const page = await context.newPage();
  await page.goto(url());
  // The game only registers its service worker on https, so do it by hand here.
  await page.evaluate(async () => {
    await navigator.serviceWorker.register("sw.js");
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  // Drop the browser's own cache, so only the service worker's copy is left.
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.clearBrowserCache");
  await page.reload();
  await page.locator("#hplay").click();
  await page.locator("#shop button[data-t=pepper]").waitFor({ state: "attached" });
  assert.deepEqual(errors, []);
});
