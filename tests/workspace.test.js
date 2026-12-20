import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium, webkit } from "playwright";
import { preview } from "../tools/preview.js";

async function open(t, route = "?group=workspace#components", width = 1280) {
  const { server, url } = await preview();
  t.after(() => server.close());
  const b = process.env.WEBKIT_PATH
    ? await webkit.launch({ executablePath: process.env.WEBKIT_PATH })
    : await chromium.launch({ channel: "chromium" });
  t.after(() => b.close());
  const p = await b.newPage({
    viewport: { width, height: 860 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  t.after(() => assert.deepEqual(errors, []));
  p.setDefaultTimeout(6000);
  await p.goto(url + route);
  await p.locator("main").first().waitFor();
  await p.evaluate(() => document.fonts.ready);
  return p;
}

test("Editorial persists, responds to touch widths and yields to Compact", async (t) => {
  const p = await open(t, "?theme=ink#tokens");
  await p.getByRole("button", { name: "Editorial", exact: true }).click();
  await p.reload();
  const hit = () =>
    p
      .locator("body")
      .evaluate((e) => getComputedStyle(e).getPropertyValue("--op-hit").trim());
  assert.equal(await hit(), "32px");
  assert.equal(
    await p.locator("html").getAttribute("data-theme"),
    "overprint-ink",
  );
  assert.equal(
    await p.locator(".op-table").evaluate((e) => getComputedStyle(e).fontSize),
    "13px",
  );
  await p.setViewportSize({ width: 390, height: 844 });
  assert.equal(await hit(), "36px");
  await p.getByRole("switch", { name: "Compact", exact: true }).check();
  assert.equal(await hit(), "32px");
  await p.keyboard.press("Control+k");
  await p
    .getByRole("combobox", { name: "Search commands" })
    .fill("editorial spacing");
  await p.keyboard.press("Enter");
  assert.equal(await hit(), "36px");
  assert.equal(
    await p.getByRole("switch", { name: "Compact", exact: true }).isChecked(),
    false,
  );
});
