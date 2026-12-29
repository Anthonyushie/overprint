import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "../tools/preview.js";
test("offline preview is opt-in, reopens without a network and clears only its own cache", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const context = await browser.newContext();
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  await page.goto(url + "?theme=night#lab");
  const bell = page.getByRole("button", { name: /Notifications, / });
  await bell.waitFor();
  assert.equal(
    await page.evaluate(
      async () => (await navigator.serviceWorker.getRegistrations()).length,
    ),
    0,
  );
  await page.evaluate(async () => {
    await caches.open("other-app");
  });
  const toggle = page.getByRole("switch", { name: "Keep available offline" });
  await bell.click();
  await toggle.click();
  await page.getByText(/Ready offline/).waitFor();
  const paths = await page.evaluate(async () => {
    const name = (await caches.keys()).find((k) =>
      k.startsWith("overprint-preview:"),
    );
    return (await (await caches.open(name)).keys()).map(
      (req) => new URL(req.url).pathname,
    );
  });
  assert.ok(paths.includes("/library/geist.woff2"));
  assert.ok(paths.includes("/sources.js"));
  const shared = await page
    .locator('link[rel="modulepreload"][href^="./shared-"]')
    .evaluateAll((links) => links.map((link) => new URL(link.href).pathname));
  assert.ok(shared.length > 0);
  for (const path of shared) assert.ok(paths.includes(path), path);
  assert.ok(paths.includes("/catalogue.js"));
  assert.ok(!paths.some((p) => p.includes("mcp") || p.endsWith(".json")));
  // Storage can be partially evicted while a worker is still registered.
  await page.evaluate(async () => {
    const name = (await caches.keys()).find((k) =>
      k.startsWith("overprint-preview:"),
    );
    await (await caches.open(name)).delete("/native.html");
  });
  await page.reload();
  await bell.click();
  await page.getByText(/Saved files are incomplete/).waitFor();
  assert.equal(await toggle.isChecked(), false);
  await toggle.click();
  await page.getByText(/Ready offline/).waitFor();
  await context.setOffline(true);
  await page.reload();
  await page.locator(".lab .op-node").first().waitFor();
  await page.getByText(/Offline · Sample data/).waitFor();
  assert.equal(
    await page.locator("html").getAttribute("data-theme"),
    "overprint-night",
  );
  const requests = [];
  page.on("request", (request) => {
    if (request.url() === url + "sources.js") requests.push(request.url());
  });
  await page.goto(url + "?group=ai#components");
  await page.locator(".op-network").waitFor();
  assert.equal(await page.locator(".example").count(), 4);
  const source = page.locator('[data-name="NetworkGraph"] .kit-code');
  assert.equal(await page.locator(".kit-code pre").count(), 0);
  assert.equal(requests.length, 0);
  await source.locator("summary").click();
  assert.match(
    await source.locator("code").textContent(),
    /function NetworkGraphExample/,
  );
  await source.getByRole("button", { name: "Vue" }).click();
  assert.match(await source.locator("code").textContent(), /overprint\/vue/);
  assert.equal(requests.length, 1);
  await page.goto(url + "?theme=ink&group=workspace#components");
  const club = page.getByRole("region", { name: "Record club", exact: true });
  await club.getByRole("button", { name: "Credits", exact: true }).click();
  await club.getByRole("button", { name: "Matrix" }).click();
  await club.getByRole("table", { name: /Shared credits/ }).waitFor();
  await page.goto(url + "native.html");
  await page.getByLabel("Add a sleeve").check();
  await context.setOffline(false);
  await page.goto(url + "#guide");
  await bell.click();
  await page.getByText(/Ready offline/).waitFor();
  await toggle.click();
  await page.getByText("Offline copy removed.").waitFor();
  assert.deepEqual(await page.evaluate(() => caches.keys()), ["other-app"]);
  assert.equal(
    await page.evaluate(
      async () => (await navigator.serviceWorker.getRegistrations()).length,
    ),
    0,
  );
});
