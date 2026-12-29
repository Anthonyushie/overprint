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

test("preview negotiates Brotli and gzip for text and keeps fonts and identity responses intact", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const get = (file, accept) =>
    fetch(url + file, { headers: { "Accept-Encoding": accept } });
  const script = await get("app.js", "gzip, deflate, br;q=0");
  assert.equal(script.headers.get("content-encoding"), "gzip");
  assert.equal(script.headers.get("vary"), "Accept-Encoding");
  assert.equal(script.headers.get("cache-control"), "no-store");
  const source = await script.text();
  const br = await get("app.js", "gzip, deflate, br");
  assert.equal(br.headers.get("content-encoding"), "br");
  assert.equal(br.headers.get("vary"), "Accept-Encoding");
  assert.ok(
    Number(br.headers.get("content-length")) <
      Number(script.headers.get("content-length")),
  );
  assert.ok((await br.text()) === source);
  assert.equal(
    (await get("app.js", "gzip, br;q=0.4")).headers.get("content-encoding"),
    "gzip",
  );
  assert.equal(
    (await get("app.js", "br;q=0, gzip;q=0, identity;q=0")).status,
    406,
  );
  assert.equal((await get(".preview-br.json", "br")).status, 404);
  for (const accept of [
    "gzip;q=0, *;q=1",
    "identity",
    "identity;q=1, gzip;q=0.4",
  ]) {
    const plain = await get("app.js", accept);
    assert.equal(plain.headers.get("content-encoding"), null);
    assert.equal(plain.headers.get("vary"), "Accept-Encoding");
    assert.ok((await plain.text()) === source);
  }
  const font = await get("library/geist.woff2", "gzip, br");
  assert.equal(font.headers.get("content-encoding"), null);
  assert.equal(font.headers.get("content-type"), "font/woff2");
  assert.equal((await get("app.js", "*;q=0")).status, 406);
});

test("cold mobile Lab loads its heading, styles and fonts within 134 KiB", async (t) => {
  const { page, url } = await mobile(t);
  await page.goto(url + "#lab");
  await page.getByRole("heading", { name: "Run explorer." }).waitFor();
  const resources = await page.evaluate(async () => {
    await document.fonts.ready;
    return ["navigation", "resource"]
      .flatMap((type) => performance.getEntriesByType(type))
      .filter((r) => r.name.startsWith(location.origin))
      .map((r) => [new URL(r.name).pathname, r.encodedBodySize]);
  });
  const shared = await page
    .locator('link[rel="modulepreload"][href^="./shared-"]')
    .evaluateAll((links) => links.map((link) => new URL(link.href).pathname));
  assert.ok(shared.length > 0);
  for (const path of [
    "/app.js",
    ...shared,
    "/site.css",
    "/library/overprint.css",
    "/library/geist.woff2",
    "/library/geist-mono.woff2",
  ])
    assert.ok(
      resources.some(([name, bytes]) => name === path && bytes > 0),
      path,
    );
  assert.ok(!resources.some(([name]) => name === "/catalogue.js"));
  const bytes = resources.reduce((sum, [, n]) => sum + n, 0);
  assert.ok(bytes <= 134 * 1024, JSON.stringify({ bytes, resources }));
});

test("closed preview controls leave the first page free of inactive dialogs and status messages", async (t) => {
  const { page, url } = await mobile(t);
  await page.goto(url + "#showcase");
  await page.locator(".print-card").first().waitFor();
  assert.equal(await page.locator("dialog").count(), 0);
  await page.goto(url + "#components");
  await page.locator(".example").first().waitFor();
  assert.equal(await page.locator('.kit-code [role="status"]').count(), 0);
  assert.equal(await page.locator("dialog").count(), 0);
  for (const name of ["Open dialog", "Inspect", "Try palette · 0"]) {
    const trigger = page.getByRole("button", { name, exact: true });
    await trigger.click();
    await page.getByRole("dialog").waitFor();
    await page.keyboard.press("Escape");
    await page.locator("dialog").waitFor({ state: "detached" });
    assert.ok(await trigger.evaluate((e) => document.activeElement === e));
  }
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
  // CSS shows the button before the media query change removes the rail links.
  await page.locator(".rail nav").waitFor({ state: "detached" });
  assert.equal(await workspace.count(), 0);
  await menu.tap();
  await page.locator("dialog[open] nav").waitFor();
  assert.equal(await workspace.count(), 1);
});

test("distant examples remain searchable and keyboard accessible before scrolling", async (t) => {
  const { page, url } = await mobile(t);
  // The route must be discovered before the application can execute.
  const preload = page.waitForRequest(url + "catalogue.js");
  await page.route(url + "app.js", async (route) => {
    await preload;
    await route.continue();
  });
  await Promise.all([page.goto(url + "#components"), preload]);
  const examples = page.locator(".example");
  await examples.first().waitFor();
  assert.equal(
    await page.evaluate(
      () =>
        performance
          .getEntriesByType("resource")
          .filter((r) => r.name.endsWith("/catalogue.js")).length,
    ),
    1,
  );
  // Count elements in the live page, including examples outside the viewport.
  assert.ok((await page.locator("*").count()) <= 1200);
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

test("direct links keep a heading and navigation while the example bundle loads", async (t) => {
  const { page, url } = await mobile(t);
  const pause = Promise.withResolvers();
  await page.route(url + "catalogue.js", async (route) => {
    await pause.promise;
    await route.abort();
  });
  try {
    await page.goto(url + "?group=workspace#components", {
      waitUntil: "domcontentloaded",
    });
    await page
      .getByRole("heading", { name: "Components.", exact: true })
      .waitFor();
    assert.equal(await page.locator(".example").count(), 0);
  } finally {
    pause.resolve();
  }
  await page
    .getByRole("alert")
    .filter({ hasText: "Couldn’t load the examples" })
    .waitFor();
  await page
    .getByRole("link", { name: "Run explorer", exact: true })
    .last()
    .click();
  await page.locator(".lab").waitFor();
});
