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

test("DataTable keeps identity cells, sorts by numeric values and restores secondary columns", async (t) => {
  const p = await open(t, undefined, 390);
  const table = p.getByRole("table", { name: "Edition stock" });
  await table.waitFor();
  const copies = table.getByRole("button", { name: "Copies" });
  const titles = () => table.getByRole("rowheader").allTextContents();
  assert.equal(await table.getByRole("columnheader").count(), 2);
  await copies.click();
  assert.match((await titles())[0], /Field/);
  assert.match((await titles()).at(-1), /River/);
  await copies.click();
  assert.match((await titles())[0], /Fold/);
  assert.match((await titles()).at(-1), /River/);
  assert.equal(
    await table.locator("[aria-sort]").getAttribute("aria-sort"),
    "descending",
  );
  await p
    .locator('[data-name="DataTable"]')
    .getByRole("button", { name: "Show all columns" })
    .click();
  assert.equal(await table.getByRole("columnheader").count(), 3);
  assert.equal(await table.locator("td").first().innerText(), "20");
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    0,
  );
  await p.getByRole("button", { name: "Show key columns" }).click();
  await p.setViewportSize({ width: 1580, height: 960 });
  await table.getByRole("columnheader", { name: "Medium" }).waitFor();
});

test("grouped commands match secondary text and keep active options in view", async (t) => {
  const p = await open(t, "?group=overlays#components", 390);
  await p.getByRole("button", { name: /Try palette/ }).click();
  const q = p.getByRole("combobox", { name: "Search commands" });
  await q.press("ArrowDown");
  const selected = p.getByRole("option", { selected: true });
  assert.equal(
    await selected.getAttribute("id"),
    await q.getAttribute("aria-activedescendant"),
  );
  assert.match(await selected.innerText(), /Reset count/);
  await q.fill("cotton");
  assert.equal(await p.getByRole("option").count(), 1);
  await q.press("Enter");
  await p.getByRole("button", { name: "Try palette · 1" }).waitFor();
});

test("Combobox filters keywords, preserves the selection on Escape and skips empty commits", async (t) => {
  const p = await open(t, undefined, 390);
  const field = p.getByRole("combobox", { name: "Ink stock", exact: true });
  await field.focus();
  await field.fill("citrus");
  const result = p.getByRole("option", { name: /Marigold/ });
  await result.waitFor();
  assert.equal(
    await result.getAttribute("id"),
    await field.getAttribute("aria-activedescendant"),
  );
  await field.press("Enter");
  assert.equal(await field.inputValue(), "Marigold");
  await field.press("ArrowDown");
  await field.press("ArrowUp");
  await field.press("Enter");
  assert.equal(await field.inputValue(), "Ultramarine");
  await field.fill("nothing fits");
  await field.press("Enter");
  await p.getByText(/No matches. Edit/).waitFor();
  await field.press("Escape");
  assert.equal(await field.inputValue(), "Ultramarine");
  await field.click();
  await p.getByRole("option", { name: /Marigold/ }).click();
  assert.equal(await field.inputValue(), "Marigold");
  assert.equal(await field.getAttribute("aria-expanded"), "false");
});

test("FilterBar combines facets, preserves zeroes and returns focus on removal", async (t) => {
  const p = await open(t, undefined, 390);
  const filters = p.getByRole("group", { name: "Narrow editions" });
  const stock = filters.getByRole("combobox", { name: "Stock" });
  await stock.click();
  const option = filters.getByRole("option", { name: /Linen/ });
  assert.match(await option.innerText(), /0/);
  await option.click();
  await filters.getByRole("combobox", { name: "Finish" }).click();
  await filters.getByRole("option", { name: /Gloss/ }).click();
  assert.equal(
    await filters.getByRole("button", { name: /Remove / }).count(),
    2,
  );
  await filters.getByRole("button", { name: /Remove Stock/ }).click();
  assert.equal(await stock.inputValue(), "");
  assert.equal(
    await p.evaluate(() => document.activeElement.localName),
    "legend",
  );
  await filters.getByRole("button", { name: "Clear all filters" }).click();
  assert.equal(await filters.getByRole("button").count(), 0);
});

test("AppShell follows its container and returns focus from the mobile drawer", async (t) => {
  const p = await open(t, undefined, 390);
  const shell = p.getByRole("region", { name: "Bindery" });
  const menu = shell.getByRole("button", {
    name: "More · All Bindery destinations",
  });
  await menu.click();
  const drawer = shell.getByRole("dialog", { name: "Bindery" });
  await drawer.getByRole("button", { name: /Repairs/ }).click();
  assert.equal(await drawer.count(), 0);
  assert.ok(
    await shell
      .locator(".op-shell-body")
      .evaluate((e) => document.activeElement === e),
  );
  await menu.click();
  await p.keyboard.press("Escape");
  assert.ok(await menu.evaluate((e) => document.activeElement === e));
  await menu.click();
  await p.setViewportSize({ width: 1800, height: 920 });
  const fold = shell.getByRole("button", { name: "Collapse navigation" });
  await fold.waitFor();
  assert.equal(await drawer.count(), 0);
  await fold.click();
  assert.equal(await shell.getByRole("navigation").count(), 0);
  await shell.getByRole("button", { name: "Expand navigation" }).click();
  await shell.getByRole("button", { name: /Repairs/ }).waitFor();
});

test("RelationshipGraph preserves selection, labels and zero weights across both views", async (t) => {
  const p = await open(t, undefined, 390);
  const view = p.getByRole("group", { name: "Print exchange" });
  const plot = view.getByRole("group", { name: "Select an entity" });
  await plot.getByRole("button", { name: "Dot" }).press("Space");
  const status = view.getByRole("status");
  assert.match(await status.innerText(), /Dot.*2 links/s);
  assert.equal(await plot.locator("line.op-linked").count(), 2);
  await view.getByRole("button", { name: "Matrix" }).click();
  const table = view.getByRole("table");
  await table
    .getByRole("button", { name: "Dot", pressed: true })
    .waitFor({ state: "visible" });
  assert.equal(
    await view
      .getByRole("button", { name: "Matrix" })
      .getAttribute("aria-pressed"),
    "true",
  );
  assert.equal(await plot.count(), 0);
  assert.equal(
    await table.getByRole("cell", { name: "0", exact: true }).count(),
    2,
  );
  await table.getByRole("button", { name: "Fold" }).click();
  await view.getByRole("button", { name: "Network" }).click();
  await plot.getByRole("button", { name: "Fold", pressed: true }).waitFor();
  assert.equal(await table.count(), 0);
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    0,
  );
});

test("Record club filters and opens a matching artist across views", async (t) => {
  const p = await open(t, "?group=workspace&theme=ink#components", 390);
  const club = p.getByRole("region", { name: "Record club", exact: true });
  const list = club.getByRole("table", { name: /Record sales/ });
  assert.equal(await list.getByRole("rowheader").count(), 5);
  await club.getByRole("combobox", { name: "Format" }).click();
  await club.getByRole("option", { name: "EP", exact: true }).click();
  assert.equal(await list.getByRole("rowheader").count(), 2);
  await club.getByRole("button", { name: /All Record club/ }).click();
  await club.getByRole("button", { name: /No sales today/ }).click();
  await club.getByText(/No rows/).waitFor();
  await club.getByRole("button", { name: "Clear all filters" }).click();
  assert.equal(await list.getByRole("rowheader").count(), 1);
  await club.getByRole("button", { name: "Find artist" }).click();
  const query = club.getByRole("combobox", { name: "Search commands" });
  await query.fill("slipstream");
  await query.press("Enter");
  const graph = club.getByRole("group", { name: "Shared credits" });
  await graph.getByRole("button", { name: "Lattice", pressed: true }).waitFor();
  await graph.getByRole("button", { name: "Matrix" }).click();
  await graph.getByRole("table").waitFor();
  const header = graph.getByRole("columnheader", { name: "Lattice" });
  assert.ok(await header.evaluate((e) => e.offsetWidth > e.offsetHeight));
  await club.getByRole("button", { name: /Records/ }).click();
  await list.waitFor();
  assert.equal(
    await p.evaluate(() => document.documentElement.scrollWidth - innerWidth),
    0,
  );
});
