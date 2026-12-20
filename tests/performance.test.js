import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { PNG } from "pngjs";
import { paperTile } from "../tools/grain.js";
import { preview } from "../tools/preview.js";

test("paper keeps its full tile and tone range within a 9 KiB PNG", () => {
  const tile = paperTile();
  const bytes = Buffer.from(tile.match(/base64,([^"]+)/)[1], "base64");
  assert.ok(bytes.length <= 9 * 1024, bytes.length + " bytes");
  const { width, height, data } = PNG.sync.read(bytes);
  assert.deepEqual([width, height], [128, 128]);
  const shades = new Set();
  for (let i = 0; i < data.length; i += 4) {
    assert.equal(data[i], data[i + 1]);
    assert.equal(data[i], data[i + 2]);
    shades.add(data[i]);
  }
  assert.ok(shades.size >= 16 && shades.has(0) && shades.has(255));
});

async function mobile(t) {
  const { server, url } = await preview();
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const page = await browser.newPage({
    viewport: { width: 412, height: 823 },
    isMobile: true,
    hasTouch: true,
  });
  page.setDefaultTimeout(5000);
  return { page, url };
}

test("closed preview controls leave the first page free of inactive dialogs and status messages", async (t) => {
  const { page, url } = await mobile(t);
  await page.goto(url + "#showcase");
  await page.locator(".print-card").first().waitFor();
  assert.equal(await page.locator("dialog").count(), 0);
  await page.goto(url + "#components");
  await page.locator(".example").first().waitFor();
  assert.equal(await page.locator('.kit-code [role="status"]').count(), 0);
  await page.keyboard.press("Control+k");
  const search = page.getByRole("combobox", { name: "Search commands" });
  await search.fill("NetworkGraph");
  await search.press("Escape");
  await page.keyboard.press("Control+k");
  assert.equal(await search.inputValue(), "");
});

test("a full print queue keeps the artwork within 25 elements per thumbnail", async (t) => {
  const { page, url } = await mobile(t);
  await page.goto(url + "#jobs");
  const prints = page.locator(".job-name .print");
  await prints.first().waitFor();
  const sizes = await prints.evaluateAll((els) =>
    els.map((el) => 1 + el.querySelectorAll("*").length),
  );
  assert.equal(sizes.length, 12);
  assert.ok(Math.max(...sizes) <= 25, JSON.stringify(sizes));
});

test("the mobile Lab inspector starts below the fitted graph without a layout jump", async (t) => {
  const { page, url } = await mobile(t);
  // Sample before ResizeObserver can correct a desktop-sized first frame.
  await page.addInitScript(() => {
    const frame = () => {
      const inspector = document.querySelector(".lab-inspector");
      if (inspector) window.firstTop = inspector.getBoundingClientRect().top;
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  await page.goto(url + "#lab");
  await page.waitForFunction(() => window.firstTop !== undefined);
  const { first, settled } = await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    return {
      first: window.firstTop,
      settled: document.querySelector(".lab-inspector").getBoundingClientRect()
        .top,
    };
  });
  assert.ok(Math.abs(first - settled) <= 2, JSON.stringify({ first, settled }));
});

test("workspace navigation mounts only where needed and survives a breakpoint change", async (t) => {
  const { page, url } = await mobile(t);
  await page.goto(url + "#admin");
  const workspace = page.locator('nav[aria-label="Workspace"]');
  const menu = page.getByRole("button", { name: "Open navigation" });
  await menu.waitFor();
  assert.equal(await workspace.count(), 0);
  await menu.tap();
  await page.getByRole("dialog", { name: "Overprint" }).waitFor();
  assert.equal(await workspace.count(), 1);
  await page.setViewportSize({ width: 1080, height: 820 });
  await page.locator(".rail nav").waitFor();
  assert.equal(await workspace.count(), 1);
  assert.equal(await page.locator("dialog[open]").count(), 0);
  await page.setViewportSize({ width: 390, height: 844 });
  await menu.waitFor();
  assert.equal(await workspace.count(), 0);
});

test("distant examples remain searchable and keyboard accessible before scrolling", async (t) => {
  const { page, url } = await mobile(t);
  await page.goto(url + "#components");
  const examples = page.locator(".example");
  await examples.first().waitFor();
  const last = examples.last();
  const name = await last.getAttribute("data-name");
  assert.equal(
    await last.getByRole("heading", { name, exact: true }).count(),
    1,
  );
  assert.ok((await last.boundingBox()).y > page.viewportSize().height);
  const summary = last.locator(".kit-code summary");
  await summary.focus();
  await page.keyboard.press("Enter");
  const code = last.locator(".kit-code code");
  assert.ok((await code.textContent()).includes(name + "Example"));
  await page.getByLabel("Find a component").fill(name);
  await code.waitFor();
  assert.ok(
    await summary.evaluate(
      (el) => el.getBoundingClientRect().top < innerHeight,
    ),
  );
});
