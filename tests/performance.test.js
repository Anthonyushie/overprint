import test from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "../tools/preview.js";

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
