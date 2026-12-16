import { chromium } from "playwright";
import { PNG } from "pngjs";
import { writeFile, readFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
import { preview } from "../tools/preview.js";

const { server, url } = await preview();
const update = process.argv.includes("--update");
const errors = new Set();
let browser;
try {
  browser = await chromium.launch({
    channel: "chromium",
    args: ["--mute-audio"],
  });
  const page = await browser.newPage({
    reducedMotion: "reduce",
    timezoneId: "UTC",
    locale: "en-US",
  });
  page.setDefaultTimeout(5000);
  await page.route("**/*", (route) => {
    const request = route.request().url();
    if (request.startsWith(url)) return route.continue();
    errors.add("External request");
    return route.abort();
  });
  page.on("pageerror", (e) => errors.add(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.add("Missing " + r.url().slice(url.length));
  });
  const button = (name) => page.getByRole("button", { name, exact: true });
  async function ready() {
    await page.locator("h1").waitFor();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    });
  }
  async function audit(label) {
    const issues = await page.evaluate(async () => {
      const result = await window.axe.run(document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
      });
      return result.violations.map(
        (v) =>
          v.id +
          " " +
          v.nodes
            .slice(0, 3)
            .map((n) => n.target.join(" "))
            .join(", "),
      );
    });
    for (const issue of issues) errors.add(label + " " + issue);
  }
  async function snapshot(name, mono) {
    const bytes = await page.screenshot({ animations: "disabled" });
    const { width, height, data } = PNG.sync.read(bytes);
    if (mono) {
      let count = 0;
      for (let i = 0; i < data.length; i += 4)
        if (data[i] !== data[i + 1] || data[i] !== data[i + 2]) count++;
      if (count) errors.add(name + " chromatic pixels " + count);
    }
    if (!name) return;
    const target = "docs/previews/" + name + ".png";
    if (update) {
      await mkdir("docs/previews", { recursive: true });
      await writeFile(target, bytes);
      return;
    }
    const prev = PNG.sync.read(await readFile(target));
    assert.equal(prev.width, width);
    assert.equal(prev.height, height);
    let changed = 0;
    for (let i = 0; i < data.length; i += 4)
      if (
        Math.max(
          ...[0, 1, 2].map((k) => Math.abs(data[i + k] - prev.data[i + k])),
        ) > 32
      )
        changed++;
    if (changed > width * height * 0.012)
      errors.add("Snapshot drift " + name + " " + changed);
  }
  await page.goto(url);
  await ready();
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  for (const width of [1320, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 995 });
    for (const [i, theme] of ["Pop", "Mono", "Night"].entries()) {
      await button(theme).click();
      for (const [j, slug] of [
        "showcase",
        "records",
        "workshops",
        "components",
        "tokens",
        "guide",
      ].entries()) {
        await page.goto(url + "#" + slug);
        await ready();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        );
        const label = [width, theme, slug].join(" ");
        if (overflow > 1) errors.add(label + " overflow " + overflow);
        await audit(label);
        const sample = i === j ? (width === 390 ? "mobile-" : "") + slug : null;
        if (sample || theme === "Mono")
          await snapshot(sample, theme === "Mono");
      }
      console.log("Checked", width, theme);
    }
  }
  await page.goto(url);
  await page.reload();
  await ready();
  assert.equal(
    await page.locator("html").getAttribute("data-theme"),
    "overprint-night",
  );
  await page.setViewportSize({ width: 1200, height: 840 });
  await button("View featured print").click();
  await button("Save print").click();
  await page.keyboard.press("Escape");
  assert.ok(
    await button("View featured print").evaluate(
      (e) => document.activeElement === e,
    ),
  );
  await button("Saved (1)").click();
  assert.equal(await page.locator(".print-card").count(), 1);
  await page.keyboard.press("Control+k");
  await page.getByRole("dialog").getByText("Open Studio").click();
  await page.getByRole("button", { name: /Add Shape/ }).click();
  await button("My day (1)").click();
  assert.match(
    await page.getByRole("dialog").innerText(),
    /Shape and countershape/,
  );
  await button("Close").click();
  await page.goto(url + "#records");
  await page.locator(".track").nth(1).click();
  await button("Play preview").click();
  await button("Stop preview").click();
  await page.goto(url + "#components");
  const paper = page.getByRole("switch", { name: "Paper", exact: true });
  const finish = () =>
    page.evaluate(() =>
      getComputedStyle(document.body, "::after").backgroundImage.startsWith(
        "url(",
      ),
    );
  assert.ok(await finish());
  await paper.uncheck();
  assert.equal(await finish(), false);
  await paper.check();
  await button("Night").click();
  assert.equal(
    await page
      .locator('.op-button[data-tone="primary"]')
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundColor),
    "rgb(122, 162, 247)",
  );

  const search = page.getByRole("combobox", { name: "Search commands" });
  await button("Open command palette").click();
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  await audit("Command palette");
  assert.ok(await search.evaluate((n) => n === document.activeElement));
  await search.fill("xxxyyyzzz");
  await page.getByText(/No matches/).waitFor();
  await page.keyboard.press("Escape");
  assert.ok(
    await button("Open command palette").evaluate(
      (n) => n === document.activeElement,
    ),
  );
  await page.keyboard.press("Meta+k");
  assert.equal(await search.inputValue(), "");
  await search.fill("theme");
  await search.press("ArrowDown");
  assert.equal(
    await page
      .getByRole("listbox", { name: "Commands" })
      .getByRole("option", { selected: true })
      .innerText()
      .then((t) => t.split(/\s+/).slice(0, 2).join(" ")),
    "Use Mono",
  );
  await search.press("Enter");
  assert.equal(
    await page.locator("html").getAttribute("data-theme"),
    "overprint-mono",
  );
  await button("Night").click();
  await button("Try palette · 0").click();
  await search.press("Enter");
  await button("Try palette · 1").waitFor();
  await button("Add proof · 0").click();
  await button("Add proof · 1").waitFor();
  const density = page.getByRole("switch", { name: "Compact", exact: true });
  const metrics = () =>
    page.evaluate(() => [
      document.body.scrollHeight,
      ...[".example", ".op-panel", ".op-input", ".op-table td"].map(
        (s) => document.querySelector(s).getBoundingClientRect().height,
      ),
      parseFloat(getComputedStyle(document.querySelector(".op-stack")).gap),
    ]);
  for (const width of [1200, 390]) {
    await page.setViewportSize({ width, height: 840 });
    const roomy = await metrics();
    await density.check();
    const compact = await metrics();
    assert.ok(
      compact.every((n, i) => n < roomy[i]) && compact[0] < roomy[0] * 0.82,
      JSON.stringify({ roomy, compact }),
    );
    await density.uncheck();
    assert.deepEqual(await metrics(), roomy);
    await button("Add proof · 1").waitFor();
  }
  await density.check();
  await page.reload();
  await ready();
  assert.ok(await density.isChecked());
  await density.uncheck();
  await page.setViewportSize({ width: 1200, height: 840 });
  await page.getByRole("tab", { name: "Size" }).focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(
    await page
      .getByRole("tab", { name: "Weight" })
      .getAttribute("aria-selected"),
    "true",
  );
  const sample = page.getByRole("slider", { name: "Print run sample" });
  await sample.focus();
  await sample.press("ArrowLeft");
  assert.match(await sample.getAttribute("aria-valuetext"), /Th · 0 sheets/);
  await sample.press("ArrowLeft");
  assert.match(await sample.getAttribute("aria-valuetext"), /We · n\/a/);
  await button("Bars").click();
  assert.equal(await page.locator(".op-column").count(), 4);
  await button("Line").click();
  await page.locator(".op-chart summary").click();
  await page
    .locator(".op-chart")
    .getByRole("cell", { name: "n/a", exact: true })
    .waitFor();
  await button("Mark ready").click();
  await button("Dismiss").click();
  await button("Paper notes").click();
  await page.locator(".op-popover:popover-open").waitFor();
  await page.keyboard.press("Escape");
  await page.locator(".op-popover").waitFor({ state: "hidden" });
  await button("What is gsm?").focus();
  await page.getByRole("tooltip").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("[role=tooltip]").waitFor({ state: "hidden" });
  await page.locator(".op-details summary").click();
  await page.locator(".op-details[open]").waitFor();
  await page.keyboard.press("Control+k");
  await search.fill("component switch");
  await search.press("Enter");
  assert.equal(
    await page.getByLabel("Find a component").inputValue(),
    "Switch",
  );
  assert.equal(await page.locator("article").count(), 1);
  await page.getByLabel("Show sold editions").check();
  assert.equal(
    await page
      .locator(".op-button")
      .first()
      .evaluate((n) => getComputedStyle(n).transitionDuration),
    "0s",
  );
  await page.goto(url + "native.html");
  await page.getByLabel("Add a sleeve").check();
  assert.equal(await page.locator("script").count(), 0);
  await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
  await audit("native");
  assert.deepEqual([...errors], []);
  console.log(
    "36 views, native page, snapshots, scope, navigation, audio, focus and state passed",
  );
} finally {
  await browser?.close();
  server.close();
}
