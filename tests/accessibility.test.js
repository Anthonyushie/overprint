import { test } from "node:test";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "../tools/preview.js";

test("Chromium exposes navigation, shortcuts and live updates in its accessibility tree", async (t) => {
  const { server, url } = await preview();
  t.after(() => server.close());
  const browser = await chromium.launch({ channel: "chromium" });
  t.after(() => browser.close());
  const page = await browser.newPage({ reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Accessibility.enable");
  const tree = async () =>
    (await cdp.send("Accessibility.getFullAXTree")).nodes.filter(
      (n) => !n.ignored,
    );
  const property = (node, key) =>
    node.properties.find((p) => p.name === key)?.value.value;
  const button = (name) => page.getByRole("button", { name, exact: true });
  await page.goto(url + "#admin");
  await page.getByRole("main", { name: "Overview" }).waitFor();
  await page.keyboard.press("Tab");
  assert.equal(
    await page.evaluate(() => document.activeElement.textContent.trim()),
    "Skip to content",
  );
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.id), "main");
  await button("Collapse sidebar").click();
  const sidebar = (await tree()).find(
    (n) => n.name?.value === "Expand sidebar" && n.role.value === "button",
  );
  assert.equal(property(sidebar, "expanded"), false);
  await page.getByRole("link", { name: "Components", exact: true }).click();
  await page.getByRole("main", { name: "Components" }).waitFor();
  assert.equal(await page.title(), "Components · Overprint");
  await page.getByLabel("Find a component").fill("Button");
  const save = button("Save proof");
  await save.click();
  assert.ok(await save.isDisabled());
  assert.equal(await save.getAttribute("aria-busy"), "true");
  assert.equal(
    await save.evaluate((n) => getComputedStyle(n).borderRadius),
    "0px",
  );
  await page.getByRole("switch", { name: "Saving" }).uncheck();
  assert.ok(await save.isEnabled());
  await page.getByLabel("Find a component").fill("LiveRegion");
  await button("Save revision").click();
  const nodes = await tree();
  const label = nodes.find(
    (n) => n.role.value === "StaticText" && n.name.value === "Saved revision 1",
  );
  const status = nodes.find((n) => n.nodeId === label?.parentId);
  assert.equal(status?.role.value, "status");
  assert.equal(property(status, "live"), "polite");
  assert.equal(property(status, "atomic"), true);
  const options = page.locator('dialog [role="option"]');
  assert.equal(await options.count(), 0);
  await page.keyboard.press("Control+k");
  const search = page.getByRole("combobox", { name: "Search commands" });
  await search.waitFor();
  assert.ok((await options.count()) > 1);
  await search.fill("NetworkGraph");
  assert.equal(await options.count(), 1);
  const box = (await tree()).find(
    (n) => n.role.value === "combobox" && n.name.value === "Search commands",
  );
  assert.match(box.description.value, /arrow keys/);
  assert.equal(property(box, "expanded"), true);
  assert.equal(property(box, "focused"), true);
  await page
    .getByText("1 matching command", { exact: true })
    .waitFor({ state: "attached" });
  await page.keyboard.press("Escape");
  assert.equal(await options.count(), 0);
  assert.ok(
    await button("Save revision").evaluate(
      (el) => el === document.activeElement,
    ),
  );
});
